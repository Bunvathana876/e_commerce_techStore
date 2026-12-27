import csv
from decimal import Decimal, InvalidOperation
import io

from fastapi import HTTPException, status
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.category import Category
from app.models.product import Product
from app.models.seller import Seller
from app.schemas.product import (
    ProductBulkUpdateRequest,
    ProductCreate,
    ProductCsvImportRequest,
)
from app.services.product_service import ProductService

MAX_CSV_IMPORT_ROWS = 250


def _parse_bool(raw: str | None, default: bool = True) -> bool:
    if raw is None or not raw.strip():
        return default
    val = raw.strip().lower()
    if val in {"true", "1", "yes", "y", "active"}:
        return True
    if val in {"false", "0", "no", "n", "inactive"}:
        return False
    raise ValueError(f"Invalid boolean value '{raw}'. Use true/false.")


def _parse_decimal(raw: str | None, field_name: str, *, required: bool) -> Decimal | None:
    if raw is None or not raw.strip():
        if required:
            raise ValueError(f"Missing required field '{field_name}'.")
        return None
    cleaned = raw.strip().lstrip("$").replace(",", "")
    try:
        return Decimal(cleaned)
    except InvalidOperation as exc:
        raise ValueError(f"Invalid decimal for '{field_name}': '{raw}'.") from exc


def _parse_int(raw: str | None, field_name: str, *, default: int | None = None) -> int:
    if raw is None or not raw.strip():
        if default is not None:
            return default
        raise ValueError(f"Missing required field '{field_name}'.")
    try:
        return int(raw.strip())
    except ValueError as exc:
        raise ValueError(f"Invalid integer for '{field_name}': '{raw}'.") from exc


class ProductBulkService:
    """Admin bulk catalog mutations and validated CSV product importer."""

    @staticmethod
    def bulk_update_products(
        db: Session,
        request: ProductBulkUpdateRequest,
    ) -> dict[str, object]:
        updated_ids: list[int] = []
        failed: list[dict[str, object]] = []
        seen: set[int] = set()

        for product_id in request.product_ids:
            if product_id in seen:
                continue
            seen.add(product_id)

            product = db.get(Product, product_id)
            if not product:
                failed.append({"product_id": product_id, "detail": "Product not found."})
                continue

            if request.stock_delta is not None:
                next_stock = product.stock + request.stock_delta
                if next_stock < 0:
                    failed.append(
                        {
                            "product_id": product_id,
                            "detail": f"Stock cannot drop below 0 (current: {product.stock}).",
                        }
                    )
                    continue
                product.stock = next_stock

            if request.is_active is not None:
                product.is_active = request.is_active

            updated_ids.append(product_id)

        if updated_ids:
            db.commit()

        return {
            "updated_ids": updated_ids,
            "updated_count": len(updated_ids),
            "failed": failed,
        }

    @staticmethod
    def import_products_csv(
        db: Session,
        request: ProductCsvImportRequest,
    ) -> dict[str, object]:
        raw_text = request.csv_content.lstrip("\ufeff").strip()
        if not raw_text:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CSV content is empty.",
            )

        reader = csv.DictReader(io.StringIO(raw_text))
        if not reader.fieldnames:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CSV file must include a header row.",
            )

        normalized_headers = [h.strip().lower() for h in reader.fieldnames if h is not None]
        if "name" not in normalized_headers or "price" not in normalized_headers:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CSV header must include at least 'name', 'price', and 'category_id' (or 'category').",
            )
        if "category_id" not in normalized_headers and "category" not in normalized_headers:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CSV header must include 'category_id' or 'category'.",
            )

        categories = list(db.scalars(select(Category)).all())
        category_by_id = {c.id: c for c in categories}
        category_by_name = {c.name.strip().lower(): c for c in categories}
        seller_ids = set(db.scalars(select(Seller.id)).all())

        valid_payloads: list[tuple[int, ProductCreate, str]] = []
        errors: list[dict[str, object]] = []
        total_rows = 0

        for idx, raw_row in enumerate(reader, start=2):
            if total_rows >= MAX_CSV_IMPORT_ROWS:
                errors.append(
                    {
                        "row": idx,
                        "message": f"Maximum import limit of {MAX_CSV_IMPORT_ROWS} rows exceeded.",
                    }
                )
                break

            row = {
                (k or "").strip().lower(): (v.strip() if isinstance(v, str) else "")
                for k, v in raw_row.items()
            }
            if not any(row.values()):
                continue
            total_rows += 1

            try:
                name = row.get("name", "")
                if not name:
                    raise ValueError("Product name is required.")

                category_obj = None
                if row.get("category_id"):
                    cat_id = _parse_int(row.get("category_id"), "category_id")
                    category_obj = category_by_id.get(cat_id)
                    if not category_obj:
                        raise ValueError(f"Category ID {cat_id} does not exist.")
                elif row.get("category"):
                    category_obj = category_by_name.get(row["category"].lower())
                    if not category_obj:
                        raise ValueError(f"Category '{row['category']}' not found.")
                else:
                    raise ValueError("Missing required 'category_id' or 'category'.")

                seller_id = None
                if row.get("seller_id"):
                    seller_id = _parse_int(row.get("seller_id"), "seller_id")
                    if seller_id not in seller_ids:
                        raise ValueError(f"Seller ID {seller_id} does not exist.")

                price = _parse_decimal(row.get("price"), "price", required=True)
                discount_price = _parse_decimal(
                    row.get("discount_price"), "discount_price", required=False
                )
                stock = _parse_int(row.get("stock"), "stock", default=0)
                is_active = _parse_bool(row.get("is_active"), default=True)
                description = row.get("description") or None
                image_url = row.get("image_url") or None

                payload = ProductCreate(
                    category_id=category_obj.id,
                    seller_id=seller_id,
                    name=name,
                    description=description,
                    price=price,
                    discount_price=discount_price,
                    stock=stock,
                    image_url=image_url,
                    is_active=is_active,
                )
                valid_payloads.append((idx, payload, category_obj.name))
            except ValidationError as exc:
                first_msg = exc.errors()[0].get("msg", "Validation failed")
                errors.append({"row": idx, "message": first_msg})
            except ValueError as exc:
                errors.append({"row": idx, "message": str(exc)})

        if total_rows == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CSV contains no product rows.",
            )

        preview = [
            {
                "row": row_num,
                "name": p.name,
                "category": cat_name,
                "price": f"{p.price:.2f}",
                "discount_price": f"{p.discount_price:.2f}" if p.discount_price else None,
                "stock": p.stock,
                "is_active": p.is_active,
            }
            for row_num, p, cat_name in valid_payloads[:25]
        ]

        if request.dry_run:
            return {
                "dry_run": True,
                "total_rows": total_rows,
                "valid_count": len(valid_payloads),
                "error_count": len(errors),
                "created_count": 0,
                "created_ids": [],
                "preview": preview,
                "errors": errors,
            }

        if not valid_payloads:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No valid rows to import. Fix validation errors and retry.",
            )

        created_ids: list[int] = []
        for row_num, payload, _cat_name in valid_payloads:
            try:
                created = ProductService.create_product(db, payload)
                created_ids.append(created.id)
            except HTTPException as exc:
                db.rollback()
                errors.append({"row": row_num, "message": str(exc.detail)})

        return {
            "dry_run": False,
            "total_rows": total_rows,
            "valid_count": len(valid_payloads),
            "error_count": len(errors),
            "created_count": len(created_ids),
            "created_ids": created_ids,
            "preview": preview,
            "errors": errors,
        }
