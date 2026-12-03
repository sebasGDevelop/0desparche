from datetime import date

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Booking, Experience, Review


class ExperienceRepository:
    def __init__(self, db: Session):
        self.db = db

    def all(self) -> list[Experience]:
        return list(self.db.scalars(select(Experience).order_by(Experience.id)).unique())

    def published(self) -> list[Experience]:
        query = select(Experience).where(Experience.status == "publicado").order_by(Experience.id)
        return list(self.db.scalars(query).unique())

    def by_slug(self, slug: str) -> Experience | None:
        return self.db.scalars(select(Experience).where(Experience.slug == slug)).unique().first()

    def by_id(self, experience_id: int) -> Experience | None:
        return self.db.get(Experience, experience_id)

    def by_establishment(self, establishment_id: int) -> list[Experience]:
        query = select(Experience).where(Experience.establishment_id == establishment_id)
        return list(self.db.scalars(query).unique())

    def ratings(self) -> dict[int, tuple[float, int]]:
        query = select(Review.experience_id, func.avg(Review.rating), func.count(Review.id)).group_by(Review.experience_id)
        return {row[0]: (round(float(row[1]), 1), int(row[2])) for row in self.db.execute(query)}

    def reviews(self, experience_id: int, limit: int = 12) -> list[Review]:
        query = (
            select(Review)
            .where(Review.experience_id == experience_id)
            .order_by(Review.created_at.desc(), Review.id.desc())
            .limit(limit)
        )
        return list(self.db.scalars(query).unique())

    def taken(self, experience_id: int, day: date) -> dict[str, int]:
        query = (
            select(Booking.time, func.sum(Booking.people))
            .where(
                Booking.experience_id == experience_id,
                Booking.day == day,
                Booking.status.in_(["confirmada", "asistida"]),
            )
            .group_by(Booking.time)
        )
        return {row[0]: int(row[1]) for row in self.db.execute(query)}
