from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Attendance, Booking, Commission, Experience, Review


class BookingRepository:
    def __init__(self, db: Session):
        self.db = db

    def by_code(self, code: str) -> Booking | None:
        return self.db.scalars(select(Booking).where(Booking.code == code.upper())).unique().first()

    def by_id(self, booking_id: int) -> Booking | None:
        return self.db.get(Booking, booking_id)

    def for_user(self, user_id: int) -> list[Booking]:
        query = select(Booking).where(Booking.user_id == user_id).order_by(Booking.day, Booking.time)
        return list(self.db.scalars(query).unique())

    def for_establishment(self, establishment_id: int) -> list[Booking]:
        query = (
            select(Booking)
            .join(Experience, Booking.experience_id == Experience.id)
            .where(Experience.establishment_id == establishment_id)
            .order_by(Booking.day, Booking.time)
        )
        return list(self.db.scalars(query).unique())

    def commissions(self, establishment_id: int) -> list[Commission]:
        query = select(Commission).where(Commission.establishment_id == establishment_id)
        return list(self.db.scalars(query))

    def reviewed_ids(self, user_id: int) -> set[int]:
        query = select(Review.booking_id).where(Review.user_id == user_id, Review.booking_id.is_not(None))
        return {row for row in self.db.scalars(query)}

    def attendance(self, booking_id: int) -> Attendance | None:
        return self.db.scalars(select(Attendance).where(Attendance.booking_id == booking_id)).first()
