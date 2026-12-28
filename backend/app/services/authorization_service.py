from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.product import Product
from app.models.seller import Seller
from app.models.user import User


class AuthorizationService:
    @staticmethod
    def is_admin(user: User | None) -> bool:
        return user is not None and user.role == "admin"

    @staticmethod
    def is_active_seller_store(seller: Seller | None) -> bool:
        return seller is not None and (seller.status or "").strip().lower() == "active"

    @staticmethod
    def seller_ids(db: Session, user: User | None) -> list[int]:
        if user is None or user.role != "seller":
            return []
        return list(db.scalars(select(Seller.id).where(
            Seller.user_id == user.id, func.lower(Seller.status) == "active"
        )).all())

    @staticmethod
    def require_active_seller_store(db: Session, user: User) -> Seller:
        sellers = list(
            db.scalars(
                select(Seller)
                .where(Seller.user_id == user.id)
                .order_by(Seller.id.asc())
            ).all()
        )
        if not sellers:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Seller store profile not found.",
            )
        for store in sellers:
            if AuthorizationService.is_active_seller_store(store):
                return store
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="An active seller account is required.",
        )

    @staticmethod
    def require_seller(db: Session, user: User, seller_id: int | None) -> None:
        if AuthorizationService.is_admin(user):
            return
        if seller_id not in AuthorizationService.seller_ids(db, user):
            raise HTTPException(status_code=403, detail="Permission denied for this seller.")

    @staticmethod
    def require_product(db: Session, user: User, product_id: int) -> None:
        if AuthorizationService.is_admin(user):
            return
        product = db.scalar(select(Product).where(
            Product.id == product_id,
            Product.seller_id.in_(AuthorizationService.seller_ids(db, user)),
        ))
        if product is None:
            raise HTTPException(status_code=404, detail="Product not found.")
