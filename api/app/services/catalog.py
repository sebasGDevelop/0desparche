from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core import clock
from app.core.config import get_settings
from app.models import Booking, Experience, Interaction
from app.repositories.experiences import ExperienceRepository
from app.schemas.experience import (
    Availability,
    ExperienceCard,
    ExperienceDetail,
    Recommendation,
    ReviewOut,
    Slot,
)
from app.services.errors import NotFound

BUDGETS = {"30": 30000, "60": 60000, "100": 100000}
COMPANIONS = {"solo", "pareja", "parche", "familia"}
ZONES = {
    "chapinero": {"Chapinero", "Chapinero Alto", "Zona G"},
    "teusaquillo": {"Teusaquillo"},
    "centro": {"La Candelaria"},
    "usaquen": {"Usaquén"},
}


def final_price(experience: Experience) -> int:
    if not experience.promo_percent:
        return experience.price
    value = experience.price * (100 - experience.promo_percent) / 100
    return int(round(value / 100) * 100)


def to_card(experience: Experience, rating: tuple[float, int] | None) -> ExperienceCard:
    score, count = rating or (0.0, 0)
    return ExperienceCard(
        id=experience.id,
        slug=experience.slug,
        title=experience.title,
        tagline=experience.tagline,
        category=experience.category,
        vibe=experience.vibe,
        effort=experience.effort,
        companions=experience.companions,
        price=experience.price,
        final_price=final_price(experience),
        promo_percent=experience.promo_percent,
        promo_label=experience.promo_label,
        duration_min=experience.duration_min,
        zone=experience.establishment.zone,
        place=experience.establishment.name,
        lat=experience.establishment.lat,
        lng=experience.establishment.lng,
        cover=experience.cover,
        photo=experience.photo,
        rating=score,
        review_count=count,
    )


class CatalogService:
    def __init__(self, db: Session):
        self.repo = ExperienceRepository(db)

    def cards(self) -> list[ExperienceCard]:
        ratings = self.repo.ratings()
        return [to_card(e, ratings.get(e.id)) for e in self.repo.published()]

    def card(self, experience: Experience) -> ExperienceCard:
        return to_card(experience, self.repo.ratings().get(experience.id))

    def detail(self, slug: str) -> ExperienceDetail:
        experience = self.repo.by_slug(slug)
        if experience is None or experience.status != "publicado":
            raise NotFound("Ese plan no existe o ya no está disponible")
        card = self.card(experience)
        reviews = [
            ReviewOut(
                id=r.id,
                author=r.author_name,
                rating=r.rating,
                comment=r.comment,
                created_at=r.created_at.date().isoformat() if r.created_at else "",
                verified=True,
            )
            for r in self.repo.reviews(experience.id)
        ]
        return ExperienceDetail(
            **card.model_dump(),
            description=experience.description,
            includes=experience.includes,
            address=experience.establishment.address,
            times=experience.times,
            weekdays=experience.weekdays,
            min_people=experience.min_people,
            max_people=experience.max_people,
            photo_credit=experience.photo_credit,
            cancel_hours=get_settings().cancel_hours,
            reviews=reviews,
        )

    def availability(self, slug: str, day: date) -> Availability:
        experience = self.repo.by_slug(slug)
        if experience is None:
            raise NotFound("Ese plan no existe o ya no está disponible")
        return self.slots_for(experience, day)

    def slots_for(self, experience: Experience, day: date) -> Availability:
        if day < clock.today() or day.weekday() not in experience.weekdays:
            return Availability(day=day.isoformat(), open=False, slots=[])
        taken = self.repo.taken(experience.id, day)
        current = clock.now()
        slots = []
        for time in experience.times:
            if day == current.date() and clock.starts_at(day, time) <= current + timedelta(minutes=30):
                continue
            slots.append(Slot(time=time, spots=max(experience.capacity - taken.get(time, 0), 0)))
        return Availability(day=day.isoformat(), open=bool(slots), slots=slots)

    def is_open(self, experience: Experience, days: list[date]) -> bool:
        return any(any(s.spots > 0 for s in self.slots_for(experience, d).slots) for d in days)

    def affinity(self, user_id: int | None) -> dict[str, float]:
        if user_id is None:
            return {}
        weights: dict[str, float] = {}
        db = self.repo.db
        booked = db.scalars(select(Booking).where(Booking.user_id == user_id, Booking.status != "cancelada")).unique()
        for booking in booked:
            category = booking.experience.category
            weights[category] = weights.get(category, 0) + 0.3
        slugs = {e.slug: e.category for e in self.repo.published()}
        views = db.scalars(
            select(Interaction)
            .where(Interaction.user_id == user_id, Interaction.kind == "vista_plan")
            .order_by(Interaction.id.desc())
            .limit(60)
        )
        for view in views:
            category = slugs.get((view.data or {}).get("plan", ""))
            if category:
                weights[category] = weights.get(category, 0) + 0.1
        return {k: min(v, 1.0) for k, v in weights.items()}

    def recommend(
        self, when: str, company: str, budget: str, where: str = "cualquiera", user_id: int | None = None
    ) -> Recommendation:
        today = clock.today()
        if when == "hoy":
            days = [today]
        elif when == "finde":
            offset = (5 - today.weekday()) % 7
            saturday = today + timedelta(days=offset)
            days = [d for d in (saturday, saturday + timedelta(days=1)) if d >= today]
            if today.weekday() == 6:
                days = [today]
        else:
            days = [today + timedelta(days=i) for i in range(7)]
        limit = BUDGETS.get(budget)
        ratings = self.repo.ratings()
        experiences = [e for e in self.repo.published() if self.is_open(e, days)]
        zones = ZONES.get(where, set())
        likes = self.affinity(user_id)

        def fits(e: Experience, strict_company: bool, stretch: float) -> bool:
            if limit is not None and final_price(e) > limit * stretch:
                return False
            if strict_company and company in COMPANIONS and company not in e.companions:
                return False
            return True

        def score(e: Experience) -> float:
            rating, count = ratings.get(e.id, (4.0, 0))
            bonus = 0.3 if e.promo_percent else 0
            near = 1.2 if e.establishment.zone in zones else 0
            return rating + min(count, 5) * 0.05 + bonus + near + likes.get(e.category, 0)

        relaxed = False
        note = ""
        picked = [e for e in experiences if fits(e, True, 1)]
        if len(picked) < 3:
            relaxed = True
            picked = [e for e in experiences if fits(e, False, 1)]
            note = "Encontramos pocos planes exactos, así que sumamos algunos que también te pueden servir"
        if len(picked) < 3:
            picked = [e for e in experiences if fits(e, False, 1.4)]
            note = "Encontramos pocos planes dentro de tu presupuesto, así que sumamos unos un poco por encima"
        if len(picked) < 3 and when == "hoy":
            week = [today + timedelta(days=i) for i in range(7)]
            extra = [e for e in self.repo.published() if e not in picked and self.is_open(e, week) and fits(e, False, 1.4)]
            picked += extra
            relaxed = True
            note = "Para hoy quedan pocos cupos, así que te mostramos también planes de esta semana"
        ordered = sorted(picked, key=score, reverse=True)
        chosen: list[Experience] = []
        used_categories: set[str] = set()
        for e in ordered:
            if e.category not in used_categories:
                chosen.append(e)
                used_categories.add(e.category)
            if len(chosen) == 5:
                break
        for e in ordered:
            if len(chosen) >= 5:
                break
            if e not in chosen:
                chosen.append(e)
        return Recommendation(
            plans=[to_card(e, ratings.get(e.id)) for e in chosen[:5]],
            relaxed=relaxed,
            note=note,
        )
