import csv
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import io
import json

from fastapi import HTTPException, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models.order import Order, OrderItem
from app.models.product import Product
from app.models.seller import Seller
from app.models.user import User
from app.services.authorization_service import AuthorizationService
from app.services.order_service import OrderService
from app.services.reporting_service import ReportingService, sanitize_csv_cell

ALLOWED_EXPORT_FORMATS = {"csv", "json"}


def build_csv_from_dicts(headers: list[str], rows: list[dict[str, object]]) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(headers)
    for row in rows:
        writer.writerow([sanitize_csv_cell(row.get(col, "")) for col in headers])
    return output.getvalue()


def _normalize_format(export_format: str) -> str:
    normalized = (export_format or "csv").strip().lower()
    if normalized not in ALLOWED_EXPORT_FORMATS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid export format. Allowed values: 'csv', 'json'.",
        )
    return normalized


def _format_decimal(value: Decimal | float | int | None) -> str:
    if value is None:
        return ""
    return f"{Decimal(str(value)):.2f}"


def _format_items_summary(items: list[OrderItem]) -> str:
    return "; ".join(f"{item.product_name} x{item.quantity}" for item in items)


def _derive_stock_status(product: Product) -> str:
    if not product.is_active:
        return "inactive"
    if product.stock <= 0:
        return "out_of_stock"
    if product.stock <= 10:
        return "low_stock"
    return "in_stock"


class ExportService:
    """Role-scoped, formula-safe CSV and JSON data export service."""

    @staticmethod
    def build_download_response(
        *,
        filename_prefix: str,
        export_format: str,
        headers: list[str],
        rows: list[dict[str, object]],
        meta: dict[str, object] | None = None,
    ) -> Response:
        fmt = _normalize_format(export_format)
        date_stamp = datetime.now(timezone.utc).strftime("%Y%m%d")
        filename = f"{filename_prefix}-{date_stamp}.{fmt}"

        if fmt == "json":
            payload: dict[str, object] = {
                "exported_at": datetime.now(timezone.utc).isoformat(),
                "count": len(rows),
                "items": rows,
            }
            if meta:
                payload["summary"] = meta
            body = json.dumps(payload, indent=2, default=str)
            media_type = "application/json; charset=utf-8"
        else:
            body = build_csv_from_dicts(headers, rows)
            media_type = "text/csv; charset=utf-8"

        return Response(
            content=body,
            media_type=media_type,
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Cache-Control": "no-store",
            },
        )

    @staticmethod
    def export_orders(
        db: Session,
        *,
        status_filter: str | None = None,
        payment_status: str | None = None,
        days: int | None = None,
        search: str | None = None,
    ) -> tuple[list[str], list[dict[str, object]]]:
        query = (
            select(Order)
            .options(selectinload(Order.items), selectinload(Order.user))
            .order_by(Order.created_at.desc(), Order.id.desc())
        )

        if status_filter and status_filter.strip().lower() not in {"all", ""}:
            query = query.where(func.lower(Order.status) == status_filter.strip().lower())
        if payment_status and payment_status.strip().lower() not in {"all", ""}:
            query = query.where(
                func.lower(Order.payment_status) == payment_status.strip().lower()
            )
        if days is not None:
            bounded_days = max(1, min(3650, days))
            cutoff = (datetime.now(timezone.utc) - timedelta(days=bounded_days)).replace(
                tzinfo=None
            )
            query = query.where(Order.created_at >= cutoff)
        if search and search.strip():
            raw = search.strip()
            digits = raw.upper().removeprefix("#ORD-").removeprefix("ORD-").lstrip("#")
            term = f"%{raw}%"
            filters = [
                Order.shipping_address.ilike(term),
                Order.payment_method.ilike(term),
                Order.user.has(
                    or_(User.name.ilike(term), User.email.ilike(term))
                ),
            ]
            if digits.isdigit():
                filters.append(Order.id == int(digits))
            query = query.where(or_(*filters))

        orders = list(db.scalars(query).all())
        headers = [
            "order_number",
            "order_id",
            "customer_name",
            "customer_email",
            "status",
            "payment_status",
            "payment_method",
            "items_count",
            "items_summary",
            "subtotal",
            "discount_amount",
            "coupon_code",
            "shipping_fee",
            "total",
            "shipping_address",
            "created_at",
        ]
        rows: list[dict[str, object]] = []
        for order in orders:
            rows.append(
                {
                    "order_number": f"ORD-{order.id}",
                    "order_id": order.id,
                    "customer_name": order.user.name if order.user else "",
                    "customer_email": order.user.email if order.user else "",
                    "status": order.status,
                    "payment_status": order.payment_status,
                    "payment_method": order.payment_method,
                    "items_count": sum(item.quantity for item in order.items),
                    "items_summary": _format_items_summary(order.items),
                    "subtotal": _format_decimal(order.subtotal),
                    "discount_amount": _format_decimal(order.discount_amount),
                    "coupon_code": order.coupon_code or "",
                    "shipping_fee": _format_decimal(order.shipping_fee),
                    "total": _format_decimal(order.total),
                    "shipping_address": order.shipping_address,
                    "created_at": order.created_at.isoformat(),
                }
            )
        return headers, rows

    @staticmethod
    def export_products(
        db: Session,
        *,
        category_id: int | None = None,
        status_filter: str | None = None,
        search: str | None = None,
        seller_id: int | None = None,
    ) -> tuple[list[str], list[dict[str, object]]]:
        query = (
            select(Product)
            .options(selectinload(Product.category), selectinload(Product.seller))
            .order_by(Product.created_at.desc(), Product.id.desc())
        )

        if seller_id is not None:
            query = query.where(Product.seller_id == seller_id)
        if category_id is not None:
            query = query.where(Product.category_id == category_id)
        if search and search.strip():
            term = f"%{search.strip()}%"
            query = query.where(
                or_(Product.name.ilike(term), Product.description.ilike(term))
            )

        normalized_status = (status_filter or "").strip().lower()
        if normalized_status == "active":
            query = query.where(Product.is_active.is_(True))
        elif normalized_status == "inactive":
            query = query.where(Product.is_active.is_(False))
        elif normalized_status == "low_stock":
            query = query.where(Product.stock > 0, Product.stock <= 10)
        elif normalized_status == "out_of_stock":
            query = query.where(Product.stock <= 0)

        products = list(db.scalars(query).all())
        headers = [
            "product_id",
            "name",
            "category",
            "seller",
            "price",
            "discount_price",
            "effective_price",
            "stock",
            "stock_status",
            "rating",
            "is_active",
            "created_at",
        ]
        rows: list[dict[str, object]] = []
        for product in products:
            effective = (
                product.discount_price
                if product.discount_price is not None and product.discount_price < product.price
                else product.price
            )
            rows.append(
                {
                    "product_id": product.id,
                    "name": product.name,
                    "category": product.category.name if product.category else "",
                    "seller": product.seller.name if product.seller else "",
                    "price": _format_decimal(product.price),
                    "discount_price": _format_decimal(product.discount_price),
                    "effective_price": _format_decimal(effective),
                    "stock": product.stock,
                    "stock_status": _derive_stock_status(product),
                    "rating": _format_decimal(product.rating),
                    "is_active": "true" if product.is_active else "false",
                    "created_at": product.created_at.isoformat(),
                }
            )
        return headers, rows

    @staticmethod
    def export_customers(
        db: Session,
        *,
        role: str | None = None,
        is_active: bool | None = None,
        search: str | None = None,
    ) -> tuple[list[str], list[dict[str, object]]]:
        query = (
            select(User)
            .options(selectinload(User.orders))
            .order_by(User.created_at.desc(), User.id.desc())
        )

        if role and role.strip().lower() not in {"all", ""}:
            query = query.where(func.lower(User.role) == role.strip().lower())
        if is_active is not None:
            query = query.where(User.is_active.is_(is_active))
        if search and search.strip():
            term = f"%{search.strip()}%"
            query = query.where(or_(User.name.ilike(term), User.email.ilike(term)))

        users = list(db.scalars(query).all())
        headers = [
            "user_id",
            "name",
            "email",
            "phone",
            "role",
            "is_active",
            "orders_count",
            "paid_orders_count",
            "total_spent",
            "created_at",
        ]
        rows: list[dict[str, object]] = []
        for user in users:
            paid_orders = [
                o
                for o in user.orders
                if (o.payment_status or "").lower() == "paid"
                and (o.status or "").lower() != "cancelled"
            ]
            total_spent = sum((Decimal(o.total) for o in paid_orders), Decimal("0.00"))
            rows.append(
                {
                    "user_id": user.id,
                    "name": user.name,
                    "email": user.email,
                    "phone": user.phone or "",
                    "role": user.role,
                    "is_active": "true" if user.is_active else "false",
                    "orders_count": len(user.orders),
                    "paid_orders_count": len(paid_orders),
                    "total_spent": _format_decimal(total_spent),
                    "created_at": user.created_at.isoformat(),
                }
            )
        return headers, rows

    @staticmethod
    def export_executive_report(
        db: Session,
        *,
        days: int = 30,
    ) -> tuple[list[str], list[dict[str, object]], dict[str, object]]:
        report = ReportingService.get_executive_report(db, days=days)
        headers = [
            "date",
            "orders_count",
            "gross_revenue",
            "refunds_total",
            "net_revenue",
        ]
        rows: list[dict[str, object]] = [
            {
                "date": point.date,
                "orders_count": point.orders_count,
                "gross_revenue": _format_decimal(point.gross_revenue),
                "refunds_total": _format_decimal(point.refunds_total),
                "net_revenue": _format_decimal(point.net_revenue),
            }
            for point in report.daily_trend
        ]
        meta: dict[str, object] = {
            "days": report.days,
            "gross_paid_revenue": _format_decimal(report.gross_paid_revenue),
            "settled_refunds_total": _format_decimal(report.settled_refunds_total),
            "pending_refund_liability": _format_decimal(report.pending_refund_liability),
            "net_revenue": _format_decimal(report.net_revenue),
            "total_orders": report.total_orders,
            "paid_orders_count": report.paid_orders_count,
            "cancelled_orders_count": report.cancelled_orders_count,
            "average_order_value": _format_decimal(report.average_order_value),
        }
        return headers, rows, meta

    @staticmethod
    def export_seller_orders(
        db: Session,
        *,
        seller: Seller,
        status_filter: str | None = None,
        search: str | None = None,
    ) -> tuple[list[str], list[dict[str, object]]]:
        if not AuthorizationService.is_active_seller_store(seller):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="An active seller account is required.",
            )

        headers = [
            "order_number",
            "order_id",
            "customer_name",
            "status",
            "payment_status",
            "payment_method",
            "seller_items_count",
            "seller_items_summary",
            "seller_subtotal",
            "shipping_address",
            "created_at",
        ]
        rows: list[dict[str, object]] = []
        page = 1
        while True:
            result = OrderService.get_seller_orders(
                db,
                seller=seller,
                status_filter=status_filter,
                search=search,
                page=page,
                limit=100,
            )
            for order in result.items:
                summary = "; ".join(
                    f"{item.product_name} x{item.quantity}" for item in order.items
                )
                rows.append(
                    {
                        "order_number": f"ORD-{order.id}",
                        "order_id": order.id,
                        "customer_name": order.user.name if order.user else "",
                        "status": order.status,
                        "payment_status": order.payment_status,
                        "payment_method": order.payment_method,
                        "seller_items_count": sum(item.quantity for item in order.items),
                        "seller_items_summary": summary,
                        "seller_subtotal": _format_decimal(order.seller_subtotal),
                        "shipping_address": order.shipping_address,
                        "created_at": order.created_at.isoformat(),
                    }
                )
            if page >= result.total_pages or not result.items:
                break
            page += 1
        return headers, rows

    @staticmethod
    def export_user_orders(
        db: Session,
        *,
        user_id: int,
        status_filter: str | None = None,
    ) -> tuple[list[str], list[dict[str, object]]]:
        query = (
            select(Order)
            .options(selectinload(Order.items))
            .where(Order.user_id == user_id)
            .order_by(Order.created_at.desc(), Order.id.desc())
        )
        if status_filter and status_filter.strip().lower() not in {"all", ""}:
            query = query.where(func.lower(Order.status) == status_filter.strip().lower())

        orders = list(db.scalars(query).all())
        headers = [
            "order_number",
            "order_id",
            "status",
            "payment_status",
            "payment_method",
            "items_count",
            "items_summary",
            "subtotal",
            "discount_amount",
            "coupon_code",
            "shipping_fee",
            "total",
            "shipping_address",
            "created_at",
        ]
        rows: list[dict[str, object]] = []
        for order in orders:
            rows.append(
                {
                    "order_number": f"ORD-{order.id}",
                    "order_id": order.id,
                    "status": order.status,
                    "payment_status": order.payment_status,
                    "payment_method": order.payment_method,
                    "items_count": sum(item.quantity for item in order.items),
                    "items_summary": _format_items_summary(order.items),
                    "subtotal": _format_decimal(order.subtotal),
                    "discount_amount": _format_decimal(order.discount_amount),
                    "coupon_code": order.coupon_code or "",
                    "shipping_fee": _format_decimal(order.shipping_fee),
                    "total": _format_decimal(order.total),
                    "shipping_address": order.shipping_address,
                    "created_at": order.created_at.isoformat(),
                }
            )
        return headers, rows
