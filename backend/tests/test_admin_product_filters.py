import pytest

from app.db.database import SessionLocal
from app.models.product import Product


@pytest.mark.parametrize("prefix", ["/api", "/api/v1"])
def test_product_status_filters_respect_visibility_and_pagination(client, headers, prefix):
    with SessionLocal() as db:
        db.get(Product, 1).stock = 5
        db.get(Product, 2).stock = 0
        db.commit()

    low_stock = client.get(f"{prefix}/products?status=low_stock&limit=1", headers=headers(1))
    assert low_stock.status_code == 200
    assert low_stock.json()["data"]["total"] == 1
    assert [item["id"] for item in low_stock.json()["data"]["items"]] == [1]

    second_page = client.get(f"{prefix}/products?page=2&limit=1&sort=price_asc", headers=headers(1))
    assert second_page.json()["data"]["total_pages"] == 2
    assert [item["id"] for item in second_page.json()["data"]["items"]] == [2]

    out_of_stock = client.get(f"{prefix}/products?status=out_of_stock", headers=headers(1))
    assert [item["id"] for item in out_of_stock.json()["data"]["items"]] == [2]

    inactive = client.get(f"{prefix}/products?status=inactive", headers=headers(1))
    assert [item["id"] for item in inactive.json()["data"]["items"]] == [2]

    for user_id in (None, 2):
        request_headers = headers(user_id) if user_id else {}
        hidden = client.get(f"{prefix}/products?status=inactive", headers=request_headers)
        assert hidden.status_code == 200
        assert hidden.json()["data"]["total"] == 0

    invalid = client.get(f"{prefix}/products?status=unknown", headers=headers(1))
    assert invalid.status_code == 422
