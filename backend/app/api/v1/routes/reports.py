from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.db.database import get_db
from app.models.user import User
from app.services.export_service import ExportService
from app.services.reporting_service import ReportingService

router = APIRouter(prefix="/reports", tags=["Administrative Reporting"])


@router.get("/executive", status_code=status.HTTP_200_OK)
def get_executive_report(
    days: int = Query(30, ge=1, le=3650),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    report = ReportingService.get_executive_report(db, days=days)
    return {
        "success": True,
        "message": "Executive report retrieved successfully.",
        "data": report.model_dump(),
    }


@router.get("/inventory", status_code=status.HTTP_200_OK)
def get_inventory_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    report = ReportingService.get_inventory_report(db)
    return {
        "success": True,
        "message": "Inventory report retrieved successfully.",
        "data": report.model_dump(),
    }


@router.get("/ledger-export", status_code=status.HTTP_200_OK)
def export_ledger_csv(
    ledger: str = Query(..., description="inventory or refunds"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    csv_body = ReportingService.export_ledger_csv(db, ledger)
    clean_name = "inventory" if ledger.strip().lower() == "inventory" else "refunds"
    return Response(
        content=csv_body,
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{clean_name}-ledger.csv"',
            "Cache-Control": "no-store",
        },
    )


@router.get("/export/orders", status_code=status.HTTP_200_OK)
def export_orders_report(
    export_format: str = Query("csv", alias="format", description="csv or json"),
    status_filter: str | None = Query(None, alias="status"),
    payment_status: str | None = Query(None),
    days: int | None = Query(None, ge=1, le=3650),
    search: str | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    headers, rows = ExportService.export_orders(
        db,
        status_filter=status_filter,
        payment_status=payment_status,
        days=days,
        search=search,
    )
    return ExportService.build_download_response(
        filename_prefix="orders-export",
        export_format=export_format,
        headers=headers,
        rows=rows,
    )


@router.get("/export/products", status_code=status.HTTP_200_OK)
def export_products_report(
    export_format: str = Query("csv", alias="format", description="csv or json"),
    category_id: int | None = Query(None, ge=1),
    status_filter: str | None = Query(None, alias="status"),
    search: str | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    headers, rows = ExportService.export_products(
        db,
        category_id=category_id,
        status_filter=status_filter,
        search=search,
    )
    return ExportService.build_download_response(
        filename_prefix="products-export",
        export_format=export_format,
        headers=headers,
        rows=rows,
    )


@router.get("/export/customers", status_code=status.HTTP_200_OK)
def export_customers_report(
    export_format: str = Query("csv", alias="format", description="csv or json"),
    role: str | None = Query(None),
    is_active: bool | None = Query(None),
    search: str | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    headers, rows = ExportService.export_customers(
        db,
        role=role,
        is_active=is_active,
        search=search,
    )
    return ExportService.build_download_response(
        filename_prefix="customers-export",
        export_format=export_format,
        headers=headers,
        rows=rows,
    )


@router.get("/export/executive", status_code=status.HTTP_200_OK)
def export_executive_report(
    export_format: str = Query("csv", alias="format", description="csv or json"),
    days: int = Query(30, ge=1, le=3650),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    headers, rows, meta = ExportService.export_executive_report(db, days=days)
    return ExportService.build_download_response(
        filename_prefix=f"executive-report-{days}d",
        export_format=export_format,
        headers=headers,
        rows=rows,
        meta=meta,
    )
