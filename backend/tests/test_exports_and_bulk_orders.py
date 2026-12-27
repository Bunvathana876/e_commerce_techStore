"""Tests for CSV/JSON data export endpoints, formula-injection sanitization, RBAC, and bulk order updates."""

import csv
import io

from app.db.database import SessionLocal
from app.models.product import Product


def _create_order(client, auth_headers, product_id=1, quantity=1, address="123 Main St"):
    res = client.post(
        "/api/v1/orders",
        headers=auth_headers,
        json={
            "shipping_address": address,
            "payment_method": "Cash on Delivery",
            "items": [{"product_id": product_id, "quantity": quantity}],
        },
    )
    assert res.status_code == 201, res.text
    return res.json()["data"]


def test_admin_exports_require_admin_role(client, headers):
    admin_paths = [
        "/api/reports/export/orders",
        "/api/v1/reports/export/orders",
        "/api/reports/export/products",
        "/api/reports/export/customers",
        "/api/reports/export/executive",
    ]
    for path in admin_paths:
        assert client.get(path).status_code == 401
        assert client.get(path, headers=headers(2)).status_code == 403
        assert client.get(path, headers=headers(4)).status_code == 403


def test_admin_orders_products_customers_executive_exports_csv_and_json(
    client, admin_headers, headers
):
    order = _create_order(client, headers(2), product_id=1, quantity=2, address="45 Tech Park")

    # Orders CSV export + status filter + invalid format rejection
    bad_fmt = client.get("/api/reports/export/orders?format=xlsx", headers=admin_headers)
    assert bad_fmt.status_code == 400

    orders_csv = client.get("/api/reports/export/orders?format=csv", headers=admin_headers)
    assert orders_csv.status_code == 200
    assert "text/csv" in orders_csv.headers["content-type"]
    assert 'attachment; filename="orders-export-' in orders_csv.headers["content-disposition"]
    rows = list(csv.DictReader(io.StringIO(orders_csv.text)))
    assert len(rows) == 1
    assert rows[0]["order_number"] == f"ORD-{order['id']}"
    assert rows[0]["customer_email"] == "user2@example.com"
    assert rows[0]["items_count"] == "2"

    orders_json = client.get("/api/v1/reports/export/orders?format=json&status=pending", headers=admin_headers)
    assert orders_json.status_code == 200
    payload = orders_json.json()
    assert payload["count"] == 1
    assert payload["items"][0]["order_id"] == order["id"]

    # Products export
    prod_csv = client.get("/api/reports/export/products?status=active", headers=admin_headers)
    assert prod_csv.status_code == 200
    prod_rows = list(csv.DictReader(io.StringIO(prod_csv.text)))
    assert len(prod_rows) == 1
    assert prod_rows[0]["name"] == "Fixture product"
    assert prod_rows[0]["seller"] == "Store A"

    # Customers export must not expose password_hash or secrets
    cust_json = client.get("/api/reports/export/customers?format=json&role=customer", headers=admin_headers)
    assert cust_json.status_code == 200
    cust_payload = cust_json.json()
    assert cust_payload["count"] == 2
    for row in cust_payload["items"]:
        assert "password_hash" not in row
        assert "password" not in row
    buyer_row = next(r for r in cust_payload["items"] if r["email"] == "user2@example.com")
    assert buyer_row["orders_count"] == 1

    # Executive export
    exec_json = client.get("/api/reports/export/executive?format=json&days=30", headers=admin_headers)
    assert exec_json.status_code == 200
    exec_data = exec_json.json()
    assert exec_data["summary"]["days"] == 30
    assert exec_data["summary"]["total_orders"] == 1
    assert len(exec_data["items"]) >= 1

    exec_csv = client.get("/api/reports/export/executive?format=csv&days=30", headers=admin_headers)
    assert exec_csv.status_code == 200
    exec_rows = list(csv.DictReader(io.StringIO(exec_csv.text)))
    assert len(exec_rows) >= 1
    assert set(exec_rows[0].keys()) == {
        "date",
        "orders_count",
        "gross_revenue",
        "refunds_total",
        "net_revenue",
    }


def test_csv_formula_injection_is_neutralized(client, admin_headers, headers):
    with SessionLocal() as db:
        prod = db.get(Product, 1)
        prod.name = "=HYPERLINK(\"http://evil.test\",\"Click\")"
        db.commit()

    _create_order(client, headers(2), product_id=1, quantity=1, address="+CMD|' /C calc'!A0")

    prod_csv = client.get("/api/reports/export/products?format=csv", headers=admin_headers)
    assert prod_csv.status_code == 200
    prod_rows = list(csv.DictReader(io.StringIO(prod_csv.text)))
    dangerous = next(r for r in prod_rows if r["product_id"] == "1")
    assert dangerous["name"].startswith("'=")

    order_csv = client.get("/api/reports/export/orders?format=csv", headers=admin_headers)
    assert order_csv.status_code == 200
    order_rows = list(csv.DictReader(io.StringIO(order_csv.text)))
    assert order_rows[0]["shipping_address"].startswith("'+")
    assert order_rows[0]["items_summary"].startswith("'=")


def test_seller_exports_are_strictly_tenant_scoped_and_hide_buyer_email(client, headers):
    # Activate product 2 for Seller B
    with SessionLocal() as db:
        p2 = db.get(Product, 2)
        p2.is_active = True
        db.commit()

    order_a = _create_order(client, headers(2), product_id=1, quantity=1)
    order_b = _create_order(client, headers(3), product_id=2, quantity=2)

    # Customer cannot access seller export
    assert client.get("/api/seller/export/orders", headers=headers(2)).status_code == 403
    assert client.get("/api/seller/export/products", headers=headers(2)).status_code == 403

    # Seller A (user 4, store 1) only sees Order A & Product 1
    seller_a_orders = client.get("/api/seller/export/orders?format=csv", headers=headers(4))
    assert seller_a_orders.status_code == 200
    a_rows = list(csv.DictReader(io.StringIO(seller_a_orders.text)))
    assert len(a_rows) == 1
    assert a_rows[0]["order_id"] == str(order_a["id"])
    assert "customer_email" not in a_rows[0]
    assert "user2@example.com" not in seller_a_orders.text

    seller_a_products = client.get("/api/v1/seller/export/products?format=json", headers=headers(4))
    assert seller_a_products.status_code == 200
    a_prods = seller_a_products.json()["items"]
    assert [p["product_id"] for p in a_prods] == [1]

    # Seller B (user 5, store 2) only sees Order B & Product 2
    seller_b_orders = client.get("/api/seller/export/orders?format=json", headers=headers(5))
    assert seller_b_orders.status_code == 200
    b_items = seller_b_orders.json()["items"]
    assert len(b_items) == 1
    assert b_items[0]["order_id"] == order_b["id"]


def test_customer_order_export_is_strictly_owned(client, headers):
    o1 = _create_order(client, headers(2), product_id=1, quantity=1)
    o2 = _create_order(client, headers(3), product_id=1, quantity=2)

    assert client.get("/api/orders/export").status_code == 401

    res = client.get("/api/orders/export?format=csv", headers=headers(2))
    assert res.status_code == 200
    rows = list(csv.DictReader(io.StringIO(res.text)))
    assert len(rows) == 1
    assert rows[0]["order_id"] == str(o1["id"])
    assert str(o2["id"]) not in [r["order_id"] for r in rows]

    res_v1 = client.get("/api/v1/orders/export?format=json", headers=headers(3))
    assert res_v1.status_code == 200
    assert [i["order_id"] for i in res_v1.json()["items"]] == [o2["id"]]


def test_admin_bulk_order_status_update_enforces_rbac_and_state_machine(
    client, admin_headers, headers
):
    o1 = _create_order(client, headers(2), product_id=1, quantity=1)
    o2 = _create_order(client, headers(3), product_id=1, quantity=1)

    # Non-admin denied
    assert (
        client.post(
            "/api/orders/bulk-status",
            headers=headers(2),
            json={"order_ids": [o1["id"]], "status": "processing"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/orders/bulk-status",
            headers=headers(4),
            json={"order_ids": [o1["id"]], "status": "processing"},
        ).status_code
        == 403
    )

    # Cancel o2 first so it cannot transition to processing
    cancel_res = client.put(
        f"/api/orders/{o2['id']}/status",
        headers=admin_headers,
        json={"status": "cancelled"},
    )
    assert cancel_res.status_code == 200

    # Bulk update both: o1 succeeds, o2 fails cleanly with reason, unknown ID 99999 fails cleanly
    bulk_res = client.post(
        "/api/orders/bulk-status",
        headers=admin_headers,
        json={
            "order_ids": [o1["id"], o2["id"], 99999],
            "status": "processing",
            "reason": "Batch dispatch",
        },
    )
    assert bulk_res.status_code == 200, bulk_res.text
    data = bulk_res.json()["data"]
    assert data["updated_ids"] == [o1["id"]]
    assert data["updated_count"] == 1
    failed_ids = {entry["order_id"] for entry in data["failed"]}
    assert failed_ids == {o2["id"], 99999}
