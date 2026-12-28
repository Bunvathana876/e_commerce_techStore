"""Tests for Seller Orders, Seller Dashboard, Order Detail, Tracking, and Historical Seller Isolation."""

import pytest

from app.db.database import SessionLocal
from app.models.order import OrderItem
from app.models.product import Product
from app.models.seller import Seller
from app.models.user import User


FORBIDDEN_SELLER_ORDER_KEYS = (
    "user_id",
    "subtotal",
    "total",
    "discount_amount",
    "coupon_code",
    "shipping_fee",
)


@pytest.fixture(params=["/api", "/api/v1"])
def prefix(request):
    return request.param


def _assert_isolated_seller_order_payload(
    seller_order: dict,
    raw_text: str,
    *,
    expected_product_ids: list[int],
    expected_seller_subtotal: float,
    expected_buyer_name: str,
    expected_can_update: bool,
    forbidden_substrings: tuple[str, ...] = (),
) -> None:
    assert [i["product_id"] for i in seller_order["seller_items"]] == expected_product_ids
    assert [i["product_id"] for i in seller_order["items"]] == expected_product_ids
    assert float(seller_order["seller_subtotal"]) == expected_seller_subtotal
    assert seller_order["can_update_status"] is expected_can_update

    for forbidden_key in FORBIDDEN_SELLER_ORDER_KEYS:
        assert forbidden_key not in seller_order, f"Leaked {forbidden_key} in seller order payload"

    assert seller_order["user"] == {"name": expected_buyer_name}
    for sub in forbidden_substrings:
        assert sub not in raw_text, f"Leaked sensitive substring '{sub}' in seller response"


def test_mixed_seller_order_isolates_items_totals_and_customer_pii(client, headers, prefix):
    """Verify bidirectional isolation on a mixed-seller order across list, dashboard, detail, and search."""
    with SessionLocal() as db:
        prod1 = db.get(Product, 1)
        prod1.name = "Store A Mechanical Keyboard"
        prod1.price = 20
        prod2 = db.get(Product, 2)
        prod2.is_active = True
        prod2.name = "Store B Confidential SSD"
        prod2.price = 150
        buyer = db.get(User, 3)
        buyer.phone = "+85599887766"
        buyer.avatar = "https://cdn.example.com/private-avatar.png"
        db.commit()

    # Mixed order placed by Customer 3:
    # - Product 1 (Seller 1 / Store A): $20 x 1 = $20.00
    # - Product 2 (Seller 2 / Store B): $150 x 2 = $300.00
    # Whole-order subtotal = $320.00, WELCOME10 discount = $32.00, shipping = $0.00, total = $288.00
    mixed_res = client.post(
        f"{prefix}/orders",
        json={
            "shipping_address": "Street 240, Phnom Penh",
            "payment_method": "Cash on Delivery",
            "coupon_code": "WELCOME10",
            "items": [
                {"product_id": 1, "quantity": 1},
                {"product_id": 2, "quantity": 2},
            ],
        },
        headers=headers(3),
    )
    assert mixed_res.status_code == 201, mixed_res.text
    order_id = mixed_res.json()["data"]["id"]

    # Verify Seller 1 (user 4 -> Store A) sees ONLY Store A's item and $20.00 subtotal/revenue
    for endpoint_kind, res in (
        ("seller_orders_list", client.get(f"{prefix}/seller/orders", headers=headers(4))),
        ("seller_dashboard", client.get(f"{prefix}/seller/dashboard", headers=headers(4))),
        ("order_detail", client.get(f"{prefix}/orders/{order_id}", headers=headers(4))),
    ):
        assert res.status_code == 200, f"{endpoint_kind} failed: {res.text}"
        payload = res.json()["data"]
        if endpoint_kind == "seller_orders_list":
            seller_order = next(o for o in payload["items"] if o["id"] == order_id)
        elif endpoint_kind == "seller_dashboard":
            assert float(payload["gross_revenue"]) == 20.0
            assert payload["total_orders"] == 1
            seller_order = next(o for o in payload["recent_orders"] if o["id"] == order_id)
        else:
            seller_order = payload

        _assert_isolated_seller_order_payload(
            seller_order,
            res.text,
            expected_product_ids=[1],
            expected_seller_subtotal=20.0,
            expected_buyer_name="Fixture 3",
            expected_can_update=False,
            forbidden_substrings=(
                "Store B Confidential SSD",
                "WELCOME10",
                "user3@example.com",
                "+85599887766",
                "private-avatar.png",
            ),
        )

    # Verify Seller 2 (user 5 -> Store B) sees ONLY Store B's item and $300.00 subtotal/revenue
    for endpoint_kind, res in (
        ("seller_orders_list", client.get(f"{prefix}/seller/orders", headers=headers(5))),
        ("seller_dashboard", client.get(f"{prefix}/seller/dashboard", headers=headers(5))),
        ("order_detail", client.get(f"{prefix}/orders/{order_id}", headers=headers(5))),
    ):
        assert res.status_code == 200, f"{endpoint_kind} failed: {res.text}"
        payload = res.json()["data"]
        if endpoint_kind == "seller_orders_list":
            seller_order = next(o for o in payload["items"] if o["id"] == order_id)
        elif endpoint_kind == "seller_dashboard":
            assert float(payload["gross_revenue"]) == 300.0
            assert payload["total_orders"] == 1
            seller_order = next(o for o in payload["recent_orders"] if o["id"] == order_id)
        else:
            seller_order = payload

        _assert_isolated_seller_order_payload(
            seller_order,
            res.text,
            expected_product_ids=[2],
            expected_seller_subtotal=300.0,
            expected_buyer_name="Fixture 3",
            expected_can_update=False,
            forbidden_substrings=(
                "Store A Mechanical Keyboard",
                "WELCOME10",
                "user3@example.com",
                "+85599887766",
                "private-avatar.png",
            ),
        )

    # Blind search-oracle checks: Seller 1 cannot match rival product name or private buyer email
    rival_search = client.get(
        f"{prefix}/seller/orders",
        params={"search": "Confidential SSD"},
        headers=headers(4),
    )
    assert rival_search.status_code == 200
    assert rival_search.json()["data"]["items"] == []

    email_search = client.get(
        f"{prefix}/seller/orders",
        params={"search": "user3@example.com"},
        headers=headers(4),
    )
    assert email_search.status_code == 200
    assert email_search.json()["data"]["items"] == []

    # Legitimate search by own product name or buyer display name still works
    own_prod_search = client.get(
        f"{prefix}/seller/orders",
        params={"search": "Mechanical Keyboard"},
        headers=headers(4),
    )
    assert [o["id"] for o in own_prod_search.json()["data"]["items"]] == [order_id]

    buyer_name_search = client.get(
        f"{prefix}/seller/orders",
        params={"search": "Fixture 3"},
        headers=headers(4),
    )
    assert [o["id"] for o in buyer_name_search.json()["data"]["items"]] == [order_id]


def test_seller_dashboard_and_orders_endpoints(client, admin_headers, headers):
    # Customers are denied
    assert client.get("/api/v1/seller/dashboard", headers=headers(2)).status_code == 403
    assert client.get("/api/v1/seller/orders", headers=headers(2)).status_code == 403

    # Activate product 2 (seller 2) so we can test a multi-seller order as well
    with SessionLocal() as db:
        prod2 = db.get(Product, 2)
        prod2.is_active = True
        prod1 = db.get(Product, 1)
        prod1.stock = 5  # low stock (< 10)
        db.commit()

    # Order 1: single-seller (Seller 1 only)
    o1 = client.post(
        "/api/v1/orders",
        json={
            "shipping_address": "Phnom Penh Street 1",
            "payment_method": "Cash on Delivery",
            "items": [{"product_id": 1, "quantity": 2}],
        },
        headers=headers(2),
    )
    assert o1.status_code == 201
    o1_id = o1.json()["data"]["id"]

    # Order 2: multi-seller (Seller 1 + Seller 2)
    o2 = client.post(
        "/api/v1/orders",
        json={
            "shipping_address": "Siem Reap Street 2",
            "payment_method": "Cash on Delivery",
            "items": [
                {"product_id": 1, "quantity": 1},
                {"product_id": 2, "quantity": 1},
            ],
        },
        headers=headers(3),
    )
    assert o2.status_code == 201
    o2_id = o2.json()["data"]["id"]

    # Order 3: Seller 2 only (Seller 1 must NOT see it!)
    o3 = client.post(
        "/api/v1/orders",
        json={
            "shipping_address": "Battambang Street 3",
            "payment_method": "Cash on Delivery",
            "items": [{"product_id": 2, "quantity": 1}],
        },
        headers=headers(3),
    )
    assert o3.status_code == 201
    o3_id = o3.json()["data"]["id"]

    # Seller 1 dashboard KPIs
    dash_res = client.get("/api/v1/seller/dashboard", headers=headers(4))
    assert dash_res.status_code == 200, dash_res.text
    dash = dash_res.json()["data"]
    assert dash["seller_id"] == 1
    assert dash["total_products"] == 1
    assert dash["low_stock_products_count"] == 1
    assert dash["total_orders"] == 2
    assert dash["pending_orders"] == 2
    # Product 1 is $20; 2 + 1 = 3 units sold across o1 & o2 => $60.00
    assert float(dash["gross_revenue"]) == 60.0

    # Seller 1 orders listing
    orders_res = client.get("/api/v1/seller/orders", headers=headers(4))
    assert orders_res.status_code == 200, orders_res.text
    items = orders_res.json()["data"]["items"]
    returned_ids = [o["id"] for o in items]
    assert returned_ids == [o2_id, o1_id]
    assert o3_id not in returned_ids

    o1_row = next(o for o in items if o["id"] == o1_id)
    assert o1_row["can_update_status"] is True
    assert float(o1_row["seller_subtotal"]) == 40.0

    o2_row = next(o for o in items if o["id"] == o2_id)
    assert o2_row["can_update_status"] is False
    assert len(o2_row["seller_items"]) == 1
    assert len(o2_row["items"]) == 1
    assert float(o2_row["seller_subtotal"]) == 20.0

    # Search filter by address / order ID
    search_res = client.get("/api/v1/seller/orders?search=Siem", headers=headers(4))
    assert [o["id"] for o in search_res.json()["data"]["items"]] == [o2_id]

    # Seller 1 can advance status on single-seller order o1 (getting isolated response),
    # view o1 & o2 detail (isolated), and gets 404 for o3
    upd_res = client.put(f"/api/v1/orders/{o1_id}/status", json={"status": "processing"}, headers=headers(4))
    assert upd_res.status_code == 200
    _assert_isolated_seller_order_payload(
        upd_res.json()["data"],
        upd_res.text,
        expected_product_ids=[1],
        expected_seller_subtotal=40.0,
        expected_buyer_name="Fixture 2",
        expected_can_update=True,
        forbidden_substrings=("user2@example.com",),
    )
    assert client.get(f"/api/v1/orders/{o1_id}", headers=headers(4)).status_code == 200
    assert client.get(f"/api/v1/orders/{o2_id}", headers=headers(4)).status_code == 200
    assert client.get(f"/api/v1/orders/{o3_id}", headers=headers(4)).status_code == 404


def test_unrelated_seller_and_inactive_seller_access_denied(
    client, headers, password_hash, prefix
):
    """Verify unrelated active sellers, Pending/Suspended sellers, and deactivated users cannot read orders."""
    with SessionLocal() as db:
        db.get(Product, 2).is_active = True
        unrelated_user = User(
            id=50,
            name="Store C Seller",
            email="storec@example.com",
            role="seller",
            password_hash=password_hash,
            is_active=True,
        )
        db.add(unrelated_user)
        db.flush()
        db.add(
            Seller(
                id=50,
                user_id=50,
                name="Store C",
                owner_name="Owner C",
                email="storec@example.com",
                status="Active",
            )
        )
        db.flush()
        db.add(
            Product(
                id=50,
                category_id=1,
                seller_id=50,
                name="Store C Webcam",
                price=45,
                stock=10,
                is_active=True,
            )
        )
        db.commit()

    mixed_res = client.post(
        f"{prefix}/orders",
        json={
            "shipping_address": "Private Residence 99, Phnom Penh",
            "payment_method": "Cash on Delivery",
            "items": [
                {"product_id": 1, "quantity": 1},
                {"product_id": 2, "quantity": 1},
            ],
        },
        headers=headers(2),
    )
    assert mixed_res.status_code == 201
    mixed_id = mixed_res.json()["data"]["id"]

    # 1. Unrelated active Seller 3 (user 50) sees zero orders/revenue and gets 404/403 on order IDs
    c_orders = client.get(f"{prefix}/seller/orders", headers=headers(50))
    assert c_orders.status_code == 200
    assert c_orders.json()["data"]["items"] == []
    assert c_orders.json()["data"]["total"] == 0

    c_dash = client.get(f"{prefix}/seller/dashboard", headers=headers(50))
    assert c_dash.status_code == 200
    assert c_dash.json()["data"]["total_orders"] == 0
    assert float(c_dash.json()["data"]["gross_revenue"]) == 0.0
    assert c_dash.json()["data"]["recent_orders"] == []

    assert client.get(f"{prefix}/orders/{mixed_id}", headers=headers(50)).status_code == 404
    assert client.get(f"{prefix}/orders/{mixed_id}/tracking", headers=headers(50)).status_code == 404
    assert (
        client.put(
            f"{prefix}/orders/{mixed_id}/status",
            json={"status": "processing"},
            headers=headers(50),
        ).status_code
        == 403
    )
    assert (
        client.put(
            f"{prefix}/orders/{mixed_id}/tracking",
            json={"carrier": "DHL", "status": "in_transit"},
            headers=headers(50),
        ).status_code
        == 403
    )

    # 2. Inactive seller states (Pending & Suspended) on Seller 1 (user 4) deny dashboard, list, detail, tracking
    for inactive_status in ("Pending", "Suspended"):
        with SessionLocal() as db:
            db.get(Seller, 1).status = inactive_status
            db.commit()

        assert client.get(f"{prefix}/seller/orders", headers=headers(4)).status_code == 403
        assert client.get(f"{prefix}/seller/dashboard", headers=headers(4)).status_code == 403
        assert client.get(f"{prefix}/orders/{mixed_id}", headers=headers(4)).status_code == 404
        assert client.get(f"{prefix}/orders/{mixed_id}/tracking", headers=headers(4)).status_code == 404
        assert (
            client.put(
                f"{prefix}/orders/{mixed_id}/status",
                json={"status": "processing"},
                headers=headers(4),
            ).status_code
            == 403
        )
        assert (
            client.put(
                f"{prefix}/orders/{mixed_id}/tracking",
                json={"carrier": "DHL", "status": "in_transit"},
                headers=headers(4),
            ).status_code
            == 403
        )

    # 3. Deactivated user account (User.is_active = False) is denied even if store is Active
    with SessionLocal() as db:
        db.get(Seller, 1).status = "Active"
        db.get(User, 4).is_active = False
        db.commit()

    assert client.get(f"{prefix}/seller/orders", headers=headers(4)).status_code == 403
    assert client.get(f"{prefix}/seller/dashboard", headers=headers(4)).status_code == 403
    assert client.get(f"{prefix}/orders/{mixed_id}", headers=headers(4)).status_code == 403


def test_customer_admin_and_mixed_tracking_isolation(client, admin_headers, headers, prefix):
    """Preserve full OrderResponse for Customer/Admin and Seller-as-Buyer while isolating tracking notes."""
    with SessionLocal() as db:
        prod2 = db.get(Product, 2)
        prod2.is_active = True
        prod2.name = "Store B Monitor"
        prod2.price = 100
        buyer = db.get(User, 2)
        buyer.phone = "+85511223344"
        db.commit()

    # Customer 2 places mixed order ($20 + $100 = $120, WELCOME10 -$12 = $108, free shipping >= $100)
    order_res = client.post(
        f"{prefix}/orders",
        json={
            "shipping_address": "Street 51, Phnom Penh",
            "payment_method": "Cash on Delivery",
            "coupon_code": "WELCOME10",
            "items": [
                {"product_id": 1, "quantity": 1},
                {"product_id": 2, "quantity": 1},
            ],
        },
        headers=headers(2),
    )
    assert order_res.status_code == 201
    mixed_id = order_res.json()["data"]["id"]

    # Neither Seller 1 nor Seller 2 can mutate status or tracking on a mixed order
    for seller_uid in (4, 5):
        assert (
            client.put(
                f"{prefix}/orders/{mixed_id}/status",
                json={"status": "processing"},
                headers=headers(seller_uid),
            ).status_code
            == 403
        )
        assert (
            client.put(
                f"{prefix}/orders/{mixed_id}/tracking",
                json={"carrier": "J&T Express", "status": "in_transit"},
                headers=headers(seller_uid),
            ).status_code
            == 403
        )

    # Admin updates tracking with internal cross-seller notes
    admin_track = client.put(
        f"{prefix}/orders/{mixed_id}/tracking",
        json={
            "carrier": "Blue Panda Logistics",
            "tracking_number": "BP-MIX-9001",
            "status": "in_transit",
            "notes": "Internal admin note: Store B warehouse pickup scheduled separately",
        },
        headers=admin_headers,
    )
    assert admin_track.status_code == 200
    assert "Store B warehouse" in (admin_track.json()["data"]["shipment"]["notes"] or "")

    # Seller 1 can view tracking status/number for mixed order, but internal shipment notes are redacted
    seller_track = client.get(f"{prefix}/orders/{mixed_id}/tracking", headers=headers(4))
    assert seller_track.status_code == 200
    assert seller_track.json()["data"]["shipment"]["tracking_number"] == "BP-MIX-9001"
    assert seller_track.json()["data"]["shipment"]["notes"] is None
    assert "Store B warehouse" not in seller_track.text

    seller_detail = client.get(f"{prefix}/orders/{mixed_id}", headers=headers(4))
    assert seller_detail.status_code == 200
    assert seller_detail.json()["data"]["shipment"]["notes"] is None

    # Customer 2 (buyer) receives full OrderResponse on GET /orders and GET /orders/{id}
    for buyer_order in (
        client.get(f"{prefix}/orders/{mixed_id}", headers=headers(2)).json()["data"],
        client.get(f"{prefix}/orders", headers=headers(2)).json()["data"][0],
    ):
        assert sorted(i["product_id"] for i in buyer_order["items"]) == [1, 2]
        assert float(buyer_order["subtotal"]) == 120.0
        assert float(buyer_order["discount_amount"]) == 12.0
        assert buyer_order["coupon_code"] == "WELCOME10"
        assert float(buyer_order["total"]) == 108.0
        assert buyer_order["user_id"] == 2
        assert buyer_order["user"]["email"] == "user2@example.com"
        assert buyer_order["user"]["phone"] == "+85511223344"

    # Admin receives full OrderResponse on GET /orders/all, GET /orders/{id}, and PUT /orders/{id}/status
    for admin_order in (
        client.get(f"{prefix}/orders/{mixed_id}", headers=admin_headers).json()["data"],
        next(
            o
            for o in client.get(f"{prefix}/orders/all", headers=admin_headers).json()["data"]
            if o["id"] == mixed_id
        ),
        client.put(
            f"{prefix}/orders/{mixed_id}/status",
            json={"status": "processing"},
            headers=admin_headers,
        ).json()["data"],
    ):
        assert sorted(i["product_id"] for i in admin_order["items"]) == [1, 2]
        assert float(admin_order["subtotal"]) == 120.0
        assert float(admin_order["total"]) == 108.0
        assert admin_order["coupon_code"] == "WELCOME10"
        assert admin_order["user_id"] == 2
        assert admin_order["user"]["email"] == "user2@example.com"

    # Seller user (user 4) placing a personal purchase of Store B's product receives full buyer OrderResponse
    personal_res = client.post(
        f"{prefix}/orders",
        json={
            "shipping_address": "Seller Personal Home, Phnom Penh",
            "payment_method": "Cash on Delivery",
            "items": [{"product_id": 2, "quantity": 1}],
        },
        headers=headers(4),
    )
    assert personal_res.status_code == 201
    personal_id = personal_res.json()["data"]["id"]
    personal_detail = client.get(f"{prefix}/orders/{personal_id}", headers=headers(4))
    assert personal_detail.status_code == 200
    assert [i["product_id"] for i in personal_detail.json()["data"]["items"]] == [2]
    assert personal_detail.json()["data"]["user_id"] == 4
    assert "total" in personal_detail.json()["data"]


def test_historical_ownership_protected_on_product_delete_transfer_and_orphaned_items(
    client, admin_headers, headers, prefix
):
    """Verify ordered products cannot be transferred to another seller or hard-deleted via API,
    and pre-existing orphaned OrderItem rows (product_id=NULL) fail closed for sellers."""
    with SessionLocal() as db:
        db.get(Product, 2).is_active = True
        db.commit()

    # 1. Unordered product CAN be reassigned by Admin and deleted cleanly
    unordered = client.post(
        f"{prefix}/products",
        json={"category_id": 1, "seller_id": 1, "name": "Never Ordered Cable", "price": 10, "stock": 5},
        headers=admin_headers,
    )
    assert unordered.status_code == 201
    unordered_id = unordered.json()["data"]["id"]
    assert (
        client.put(
            f"{prefix}/products/{unordered_id}",
            json={"seller_id": 2},
            headers=admin_headers,
        ).status_code
        == 200
    )
    assert client.delete(f"{prefix}/products/{unordered_id}", headers=admin_headers).status_code == 200

    # 2. Place mixed order with Product 1 (Seller 1) + Product 2 (Seller 2)
    order_res = client.post(
        f"{prefix}/orders",
        json={
            "shipping_address": "Historical Ave 10, Phnom Penh",
            "payment_method": "Cash on Delivery",
            "items": [
                {"product_id": 1, "quantity": 2},
                {"product_id": 2, "quantity": 1},
            ],
        },
        headers=headers(2),
    )
    assert order_res.status_code == 201
    order_id = order_res.json()["data"]["id"]

    # 3. Admin cannot transfer ordered Product 1 to Seller 2 or clear seller_id (409 Conflict)
    for target_seller_id in (2, None):
        transfer_res = client.put(
            f"{prefix}/products/{1}",
            json={"seller_id": target_seller_id},
            headers=admin_headers,
        )
        assert transfer_res.status_code == 409, transfer_res.text

    # Seller 2 never sees Seller 1's item or revenue
    s2_detail = client.get(f"{prefix}/orders/{order_id}", headers=headers(5)).json()["data"]
    assert [i["product_id"] for i in s2_detail["items"]] == [2]

    # 4. Neither Seller 1 nor Admin can hard-delete ordered Product 1 (409 Conflict);
    #    archiving via is_active=False succeeds and preserves Seller 1's historical order & revenue!
    assert client.delete(f"{prefix}/products/1", headers=headers(4)).status_code == 409
    assert client.delete(f"{prefix}/products/1", headers=admin_headers).status_code == 409

    archive_res = client.put(
        f"{prefix}/products/1",
        json={"is_active": False},
        headers=headers(4),
    )
    assert archive_res.status_code == 200
    s1_dash = client.get(f"{prefix}/seller/dashboard", headers=headers(4)).json()["data"]
    assert float(s1_dash["gross_revenue"]) == 40.0
    assert [o["id"] for o in s1_dash["recent_orders"]] == [order_id]

    # 5. Simulate a pre-existing legacy DB row where Product 2's OrderItem has product_id=NULL:
    #    Seller 1 still must NOT see the orphaned item and still CANNOT hijack fulfillment!
    with SessionLocal() as db:
        orphan_item = db.query(OrderItem).filter(
            OrderItem.order_id == order_id,
            OrderItem.product_id == 2,
        ).one()
        orphan_item.product_id = None
        db.commit()

    s1_after_orphan = client.get(f"{prefix}/orders/{order_id}", headers=headers(4))
    assert s1_after_orphan.status_code == 200
    s1_data = s1_after_orphan.json()["data"]
    assert [i["product_id"] for i in s1_data["items"]] == [1]
    assert s1_data["can_update_status"] is False
    assert (
        client.put(
            f"{prefix}/orders/{order_id}/status",
            json={"status": "processing"},
            headers=headers(4),
        ).status_code
        == 403
    )

    # Meanwhile Customer and Admin still receive both historical snapshot items
    assert len(client.get(f"{prefix}/orders/{order_id}", headers=headers(2)).json()["data"]["items"]) == 2
    assert len(client.get(f"{prefix}/orders/{order_id}", headers=admin_headers).json()["data"]["items"]) == 2
