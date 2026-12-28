"""Tests for admin bulk product mutations and validated CSV catalog import."""

from app.db.database import SessionLocal
from app.models.product import Product


def test_bulk_update_and_csv_import_require_admin_role(client, headers):
    for role_headers in (None, headers(2), headers(4)):
        res_bulk = client.post(
            "/api/products/bulk-update",
            headers=role_headers,
            json={"product_ids": [1], "is_active": False},
        )
        res_import = client.post(
            "/api/v1/products/import-csv",
            headers=role_headers,
            json={"csv_content": "name,category_id,price,stock\nMouse,1,29.99,10", "dry_run": True},
        )
        expected = 401 if role_headers is None else 403
        assert res_bulk.status_code == expected
        assert res_import.status_code == expected


def test_bulk_update_products_handles_status_stock_and_guards_negative(client, admin_headers):
    # Deactivate product 1 & increase stock by 5; unknown ID 999 fails cleanly
    res = client.post(
        "/api/products/bulk-update",
        headers=admin_headers,
        json={"product_ids": [1, 2, 999], "is_active": True, "stock_delta": 5},
    )
    assert res.status_code == 200, res.text
    data = res.json()["data"]
    assert data["updated_ids"] == [1, 2]
    assert data["updated_count"] == 2
    assert len(data["failed"]) == 1
    assert data["failed"][0]["product_id"] == 999

    with SessionLocal() as db:
        p1 = db.get(Product, 1)
        p2 = db.get(Product, 2)
        assert p1.stock == 25 and p1.is_active is True
        assert p2.stock == 25 and p2.is_active is True

    # Negative stock delta below 0 is rejected cleanly per item
    res_neg = client.post(
        "/api/v1/products/bulk-update",
        headers=admin_headers,
        json={"product_ids": [1], "stock_delta": -50},
    )
    assert res_neg.status_code == 200
    assert res_neg.json()["data"]["updated_count"] == 0
    assert "below 0" in res_neg.json()["data"]["failed"][0]["detail"]


def test_csv_import_dry_run_and_live_import_with_validation(client, admin_headers):
    csv_body = "\n".join(
        [
            "name,category,price,discount_price,stock,is_active,description",
            "Blue Panda Mechanical Keyboard,Fixture category,129.99,99.99,15,true,RGB hot-swap",
            "Bad Discount Mouse,Fixture category,50.00,60.00,10,true,Invalid discount",
            "Missing Category Item,Nonexistent Dept,19.99,,5,true,Should fail",
            "USB-C Hub Pro,Fixture category,49.50,,25,false,7-in-1 aluminum hub",
        ]
    )

    # Dry run validates without inserting
    dry_res = client.post(
        "/api/products/import-csv",
        headers=admin_headers,
        json={"csv_content": csv_body, "dry_run": True},
    )
    assert dry_res.status_code == 200, dry_res.text
    dry_data = dry_res.json()["data"]
    assert dry_data["dry_run"] is True
    assert dry_data["total_rows"] == 4
    assert dry_data["valid_count"] == 2
    assert dry_data["error_count"] == 2
    assert dry_data["created_count"] == 0

    with SessionLocal() as db:
        assert db.query(Product).count() == 2

    # Live import creates the 2 valid rows and reports the 2 invalid rows
    live_res = client.post(
        "/api/v1/products/import-csv",
        headers=admin_headers,
        json={"csv_content": csv_body, "dry_run": False},
    )
    assert live_res.status_code == 200, live_res.text
    live_data = live_res.json()["data"]
    assert live_data["dry_run"] is False
    assert live_data["created_count"] == 2
    assert len(live_data["created_ids"]) == 2
    assert live_data["error_count"] == 2

    with SessionLocal() as db:
        assert db.query(Product).count() == 4
        kb = db.query(Product).filter(Product.name == "Blue Panda Mechanical Keyboard").one()
        assert float(kb.discount_price) == 99.99
        hub = db.query(Product).filter(Product.name == "USB-C Hub Pro").one()
        assert hub.is_active is False
