import re
import unicodedata

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Establishment, Experience, User
from app.schemas.experience import ManagedPlan, PlanIn
from app.services.errors import DomainError, Forbidden, NotFound

COVERS = {
    "Talleres": "terracota",
    "Cafés": "cafe",
    "Comida": "amarillo",
    "Cultura": "mural",
    "Juegos": "noche",
    "Aire libre": "bosque",
    "Deporte": "rojo",
    "Baile": "rojo",
    "Bienestar": "crema",
}


def managed(exp: Experience) -> ManagedPlan:
    return ManagedPlan(
        id=exp.id,
        slug=exp.slug,
        status=exp.status,
        place=exp.establishment.name,
        zone=exp.establishment.zone,
        cover=exp.cover,
        title=exp.title,
        tagline=exp.tagline,
        description=exp.description,
        category=exp.category,
        vibe=exp.vibe,
        effort=exp.effort,
        companions=exp.companions,
        includes=exp.includes,
        price=exp.price,
        duration_min=exp.duration_min,
        capacity=exp.capacity,
        min_people=exp.min_people,
        max_people=exp.max_people,
        times=exp.times,
        weekdays=exp.weekdays,
        promo_percent=exp.promo_percent,
        promo_label=exp.promo_label,
    )


def slugify(text: str) -> str:
    plain = unicodedata.normalize("NFD", text.lower()).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", plain).strip("-")[:100] or "plan"


def check(data: PlanIn) -> None:
    if data.min_people > data.max_people:
        raise DomainError("El mínimo de personas no puede ser mayor que el máximo")
    if any(not re.fullmatch(r"\d{2}:\d{2}", t) for t in data.times):
        raise DomainError("Escribe las horas como 15:00")
    if any(d < 0 or d > 6 for d in data.weekdays):
        raise DomainError("Los días van de lunes a domingo")


class PlanService:
    def __init__(self, db: Session):
        self.db = db

    def place(self, user: User) -> Establishment:
        if user.role != "partner" or user.establishment_id is None:
            raise Forbidden("Esta sección es solo para aliados")
        place = self.db.get(Establishment, user.establishment_id)
        if place is None:
            raise NotFound("No encontramos tu establecimiento")
        return place

    def owned(self, user: User, plan_id: int) -> Experience:
        place = self.place(user)
        exp = self.db.get(Experience, plan_id)
        if exp is None or exp.establishment_id != place.id:
            raise NotFound("Ese plan no es de tu negocio")
        return exp

    def mine(self, user: User) -> list[ManagedPlan]:
        place = self.place(user)
        rows = self.db.scalars(select(Experience).where(Experience.establishment_id == place.id).order_by(Experience.id))
        return [managed(e) for e in rows]

    def unique_slug(self, title: str) -> str:
        base = slugify(title)
        slug, n = base, 2
        while self.db.scalars(select(Experience).where(Experience.slug == slug)).first():
            slug, n = f"{base}-{n}", n + 1
        return slug

    def create(self, user: User, data: PlanIn) -> ManagedPlan:
        place = self.place(user)
        check(data)
        exp = Experience(
            establishment_id=place.id,
            slug=self.unique_slug(data.title),
            status="pendiente",
            cover=COVERS.get(data.category, "crema"),
            **data.model_dump(),
        )
        self.db.add(exp)
        self.db.commit()
        self.db.refresh(exp)
        return managed(exp)

    def update(self, user: User, plan_id: int, data: PlanIn) -> ManagedPlan:
        exp = self.owned(user, plan_id)
        check(data)
        for key, value in data.model_dump().items():
            setattr(exp, key, value)
        self.db.commit()
        return managed(exp)

    def admin(self, user: User) -> None:
        if user.role != "admin":
            raise Forbidden("Esta sección es solo para el equipo de 0desparche")

    def catalog(self, user: User) -> list[ManagedPlan]:
        self.admin(user)
        rows = self.db.scalars(select(Experience).order_by(Experience.id))
        order = {"pendiente": 0, "publicado": 1, "oculto": 2}
        return sorted((managed(e) for e in rows), key=lambda p: order.get(p.status, 3))

    def set_status(self, user: User, plan_id: int, status: str) -> ManagedPlan:
        self.admin(user)
        exp = self.db.get(Experience, plan_id)
        if exp is None:
            raise NotFound("Ese plan no existe")
        exp.status = status
        self.db.commit()
        return managed(exp)
