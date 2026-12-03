import secrets

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core import clock
from app.core.security import create_token, hash_password, new_code, verify_password
from app.models import Booking, Coupon, Favorite, Interaction, Review, User
from app.repositories.users import UserRepository
from app.schemas.user import LoginIn, RegisterIn, TokenOut, UserOut
from app.services.errors import Conflict, DomainError, NotFound, Unauthorized

REFERRAL_POINTS = 50

REWARDS = [
    {"key": "descuento-10", "title": "10 % en tu próximo plan", "points": 80, "percent": 10},
    {"key": "dos-por-uno", "title": "2x1 en tu próximo plan", "points": 150, "percent": 50},
    {"key": "descuento-25", "title": "25 % en cualquier plan", "points": 220, "percent": 25},
]


def user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        phone=user.phone,
        role=user.role,
        points=user.points,
        referral_code=user.referral_code,
        establishment_id=user.establishment_id,
        no_shows=user.no_shows,
    )


class AccountService:
    def __init__(self, db: Session):
        self.db = db
        self.users = UserRepository(db)

    def unique_referral(self) -> str:
        while True:
            code = new_code(6)
            if self.users.by_referral(code) is None:
                return code

    def register(self, data: RegisterIn) -> TokenOut:
        if not data.consent:
            raise DomainError("Necesitamos tu autorización para tratar tus datos y poder reservar")
        email = data.email.lower()
        if self.users.by_email(email):
            raise Conflict("Ya hay una cuenta con ese correo. Prueba entrando")
        sponsor = self.users.by_referral(data.referral) if data.referral else None
        user = User(
            name=data.name.strip(),
            email=email,
            phone=data.phone.strip(),
            password_hash=hash_password(data.password),
            role="user",
            points=REFERRAL_POINTS if sponsor else 0,
            referral_code=self.unique_referral(),
            referred_by=sponsor.referral_code if sponsor else None,
            consent_at=clock.now(),
        )
        if sponsor:
            sponsor.points += REFERRAL_POINTS
        user = self.users.add(user)
        self.db.add(Interaction(user_id=user.id, kind="registro", data={"referido": bool(sponsor)}))
        self.db.commit()
        return TokenOut(token=create_token(user.id, user.role), user=user_out(user))

    def login(self, data: LoginIn) -> TokenOut:
        user = self.users.by_email(data.email)
        if user is None or not verify_password(data.password, user.password_hash):
            raise Unauthorized("El correo o la contraseña no coinciden")
        return TokenOut(token=create_token(user.id, user.role), user=user_out(user))

    def get(self, user_id: int) -> User:
        user = self.users.by_id(user_id)
        if user is None or user.role == "eliminado":
            raise Unauthorized("Tu sesión ya no es válida, entra de nuevo")
        return user

    def export(self, user: User) -> dict:
        bookings = self.db.scalars(select(Booking).where(Booking.user_id == user.id)).unique()
        reviews = self.db.scalars(select(Review).where(Review.user_id == user.id)).unique()
        favorites = self.db.scalars(select(Favorite).where(Favorite.user_id == user.id))
        return {
            "perfil": user_out(user).model_dump(),
            "autorizacion_datos": user.consent_at.isoformat(),
            "reservas": [
                {
                    "codigo": b.code,
                    "plan": b.experience.title,
                    "dia": b.day.isoformat(),
                    "hora": b.time,
                    "personas": b.people,
                    "total": b.total,
                    "estado": b.status,
                }
                for b in bookings
            ],
            "resenas": [{"plan_id": r.experience_id, "calificacion": r.rating, "comentario": r.comment} for r in reviews],
            "favoritos": [f.experience_id for f in favorites],
        }

    def erase(self, user: User) -> None:
        self.db.execute(delete(Favorite).where(Favorite.user_id == user.id))
        self.db.execute(delete(Interaction).where(Interaction.user_id == user.id))
        self.db.execute(delete(Coupon).where(Coupon.user_id == user.id))
        for booking in self.db.scalars(select(Booking).where(Booking.user_id == user.id)).unique():
            if booking.status == "confirmada":
                booking.status = "cancelada"
        for review in self.db.scalars(select(Review).where(Review.user_id == user.id)).unique():
            review.author_name = "Usuario anónimo"
        user.name = "Usuario eliminado"
        user.email = f"eliminado-{user.id}-{secrets.token_hex(4)}@0desparche.co"
        user.phone = ""
        user.password_hash = hash_password(secrets.token_hex(16))
        user.role = "eliminado"
        user.points = 0
        self.db.commit()

    def favorites(self, user: User) -> list[int]:
        query = select(Favorite.experience_id).where(Favorite.user_id == user.id).order_by(Favorite.id.desc())
        return list(self.db.scalars(query))

    def set_favorite(self, user: User, experience_id: int, on: bool) -> list[int]:
        current = self.db.scalars(
            select(Favorite).where(Favorite.user_id == user.id, Favorite.experience_id == experience_id)
        ).first()
        if on and current is None:
            self.db.add(Favorite(user_id=user.id, experience_id=experience_id))
        if not on and current is not None:
            self.db.delete(current)
        self.db.commit()
        return self.favorites(user)

    def rewards(self, user: User) -> dict:
        coupons = self.db.scalars(select(Coupon).where(Coupon.user_id == user.id).order_by(Coupon.id.desc())).all()
        return {
            "points": user.points,
            "catalog": REWARDS,
            "coupons": [{"code": c.code, "title": c.title, "percent": c.percent, "used": c.used} for c in coupons],
        }

    def redeem(self, user: User, key: str) -> dict:
        reward = next((r for r in REWARDS if r["key"] == key), None)
        if reward is None:
            raise NotFound("Ese beneficio no existe")
        if user.points < reward["points"]:
            raise Conflict(f"Te faltan {reward['points'] - user.points} puntos para este beneficio")
        user.points -= reward["points"]
        self.db.add(
            Coupon(
                code=new_code(8),
                user_id=user.id,
                reward=reward["key"],
                title=reward["title"],
                percent=reward["percent"],
            )
        )
        self.db.commit()
        return self.rewards(user)
