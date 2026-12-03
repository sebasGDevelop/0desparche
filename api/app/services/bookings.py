from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core import clock
from app.core.config import get_settings
from app.core.security import new_code
from app.models import Booking, Coupon, Interaction, Review, User
from app.repositories.bookings import BookingRepository
from app.repositories.experiences import ExperienceRepository
from app.schemas.booking import BookingIn, BookingOut, ReviewIn
from app.services.catalog import CatalogService, final_price
from app.services.errors import Conflict, DomainError, Forbidden, NotFound
from app.services.partner import NO_SHOW_LIMIT


class BookingService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = BookingRepository(db)
        self.experiences = ExperienceRepository(db)
        self.catalog = CatalogService(db)

    def can_cancel(self, booking: Booking) -> bool:
        if booking.status != "confirmada" or booking.user.no_shows >= NO_SHOW_LIMIT:
            return False
        limit = clock.starts_at(booking.day, booking.time) - timedelta(hours=get_settings().cancel_hours)
        return clock.now() < limit

    def out(self, booking: Booking, reviewed: set[int] | None = None) -> BookingOut:
        reviewed = reviewed if reviewed is not None else self.repo.reviewed_ids(booking.user_id)
        return BookingOut(
            id=booking.id,
            code=booking.code,
            day=booking.day.isoformat(),
            time=booking.time,
            people=booking.people,
            unit_price=booking.unit_price,
            total=booking.total,
            status=booking.status,
            can_cancel=self.can_cancel(booking),
            can_review=booking.status == "asistida" and booking.id not in reviewed,
            experience=self.catalog.card(booking.experience),
        )

    def unique_code(self) -> str:
        while True:
            code = new_code(6)
            if self.repo.by_code(code) is None:
                return code

    def create(self, user: User, data: BookingIn) -> BookingOut:
        experience = self.experiences.by_id(data.experience_id)
        if experience is None or experience.status != "publicado":
            raise NotFound("Ese plan no existe o ya no está disponible")
        if not experience.min_people <= data.people <= experience.max_people:
            raise DomainError(f"Este plan es para {experience.min_people} a {experience.max_people} personas")
        availability = self.catalog.slots_for(experience, data.day)
        slot = next((s for s in availability.slots if s.time == data.time), None)
        if slot is None:
            raise Conflict("Esa hora ya no está disponible, elige otra")
        if slot.spots < data.people:
            raise Conflict(f"Solo quedan {slot.spots} cupos a esa hora")
        unit = final_price(experience)
        total = unit * data.people
        coupon = None
        if data.coupon:
            coupon = self.db.scalars(select(Coupon).where(Coupon.code == data.coupon.upper(), Coupon.user_id == user.id)).first()
            if coupon is None or coupon.used:
                raise DomainError("Ese cupón no es válido o ya lo usaste")
            if coupon.reward == "dos-por-uno" and data.people < 2:
                raise DomainError("El 2x1 aplica para reservas de 2 personas o más")
            total = int(round(total * (100 - coupon.percent) / 100 / 100) * 100)
            coupon.used = True
        booking = Booking(
            code=self.unique_code(),
            user_id=user.id,
            experience_id=experience.id,
            day=data.day,
            time=data.time,
            people=data.people,
            unit_price=unit,
            total=total,
            status="confirmada",
        )
        self.db.add(booking)
        self.db.add(
            Interaction(
                user_id=user.id,
                kind="reserva",
                data={"plan": experience.slug, "personas": data.people, "cupon": bool(coupon)},
            )
        )
        self.db.commit()
        self.db.refresh(booking)
        return self.out(booking, set())

    def mine(self, user: User) -> list[BookingOut]:
        reviewed = self.repo.reviewed_ids(user.id)
        return [self.out(b, reviewed) for b in self.repo.for_user(user.id)]

    def owned(self, user: User, code: str) -> Booking:
        booking = self.repo.by_code(code)
        if booking is None or booking.user_id != user.id:
            raise NotFound("No encontramos esa reserva")
        return booking

    def get(self, user: User, code: str) -> BookingOut:
        return self.out(self.owned(user, code))

    def cancel(self, user: User, code: str) -> BookingOut:
        booking = self.owned(user, code)
        if booking.status != "confirmada":
            raise Conflict("Esta reserva ya no se puede cancelar")
        if user.no_shows >= NO_SHOW_LIMIT:
            raise Conflict(f"Por {NO_SHOW_LIMIT} inasistencias ya no puedes cancelar gratis")
        if not self.can_cancel(booking):
            raise Conflict(f"Solo puedes cancelar gratis hasta {get_settings().cancel_hours} horas antes del plan")
        booking.status = "cancelada"
        self.db.add(Interaction(user_id=user.id, kind="cancelacion", data={"codigo": booking.code}))
        self.db.commit()
        return self.out(booking)

    def review(self, user: User, code: str, data: ReviewIn) -> BookingOut:
        booking = self.owned(user, code)
        if booking.status != "asistida":
            raise Forbidden("Puedes dejar tu reseña después de asistir al plan")
        if booking.id in self.repo.reviewed_ids(user.id):
            raise Conflict("Ya dejaste tu reseña para este plan")
        first = user.name.split()[0] if user.name else "Alguien"
        last = user.name.split()[1][0] + "." if len(user.name.split()) > 1 else ""
        self.db.add(
            Review(
                user_id=user.id,
                experience_id=booking.experience_id,
                booking_id=booking.id,
                rating=data.rating,
                comment=data.comment.strip(),
                author_name=f"{first} {last}".strip(),
            )
        )
        self.db.commit()
        return self.out(booking)
