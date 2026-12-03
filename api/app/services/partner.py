from sqlalchemy.orm import Session

from app.core import clock
from app.core.config import get_settings
from app.models import Attendance, Booking, Commission, Establishment, Interaction, User
from app.repositories.bookings import BookingRepository
from app.schemas.booking import CheckinOut
from app.schemas.partner import PartnerBooking, PartnerSummary
from app.services.errors import Conflict, Forbidden, NotFound

NO_SHOW_PENALTY = 20
NO_SHOW_LIMIT = 3


def row(booking: Booking) -> PartnerBooking:
    return PartnerBooking(
        code=booking.code,
        guest=booking.user.name,
        experience=booking.experience.title,
        day=booking.day.isoformat(),
        time=booking.time,
        people=booking.people,
        total=booking.total,
        status=booking.status,
    )


class PartnerService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = BookingRepository(db)

    def establishment(self, user: User) -> Establishment:
        if user.role != "partner" or user.establishment_id is None:
            raise Forbidden("Esta sección es solo para aliados")
        place = self.db.get(Establishment, user.establishment_id)
        if place is None:
            raise NotFound("No encontramos tu establecimiento")
        return place

    def summary(self, user: User) -> PartnerSummary:
        place = self.establishment(user)
        bookings = self.repo.for_establishment(place.id)
        commissions = self.repo.commissions(place.id)
        today = clock.today()
        attended = [b for b in bookings if b.status == "asistida"]
        return PartnerSummary(
            establishment=place.name,
            zone=place.zone,
            commission_rate=place.commission_rate,
            visits=len(attended),
            guests=sum(b.people for b in attended),
            revenue=sum(b.total for b in attended),
            commission_pending=sum(c.amount for c in commissions if c.status == "pendiente"),
            commission_paid=sum(c.amount for c in commissions if c.status == "pagada"),
            today=[row(b) for b in bookings if b.day == today and b.status != "cancelada"],
            upcoming=[row(b) for b in bookings if b.day > today and b.status == "confirmada"][:20],
            recent=[row(b) for b in reversed(attended)][:10],
        )

    def checkin(self, user: User, code: str) -> CheckinOut:
        place = self.establishment(user)
        booking = self.repo.by_code(code.strip())
        if booking is None or booking.experience.establishment_id != place.id:
            raise NotFound("Ese código no corresponde a una reserva de tu negocio")
        if booking.status == "asistida":
            raise Conflict("Esta reserva ya estaba registrada como asistida")
        if booking.status == "cancelada":
            raise Conflict("Esta reserva fue cancelada por el cliente")
        if booking.day != clock.today():
            raise Conflict(f"Esta reserva es para el {booking.day.strftime('%d/%m/%Y')} a las {booking.time}")
        points = get_settings().points_per_visit
        amount = int(round(booking.total * place.commission_rate))
        booking.status = "asistida"
        booking.user.points += points
        self.db.add(Attendance(booking_id=booking.id, points=points))
        self.db.add(Commission(establishment_id=place.id, booking_id=booking.id, amount=amount))
        self.db.add(Interaction(user_id=booking.user_id, kind="asistencia", data={"codigo": booking.code}))
        self.db.commit()
        return CheckinOut(
            code=booking.code,
            guest=booking.user.name,
            people=booking.people,
            experience=booking.experience.title,
            points=points,
            commission=amount,
        )

    def no_show(self, user: User, code: str) -> PartnerBooking:
        place = self.establishment(user)
        booking = self.repo.by_code(code.strip())
        if booking is None or booking.experience.establishment_id != place.id:
            raise NotFound("Ese código no corresponde a una reserva de tu negocio")
        if booking.status != "confirmada":
            raise Conflict("Solo puedes marcar reservas confirmadas")
        if booking.day > clock.today():
            raise Conflict("Esta reserva todavía no ha pasado")
        booking.status = "no_asistio"
        guest = booking.user
        guest.points = max(0, guest.points - NO_SHOW_PENALTY)
        guest.no_shows += 1
        self.db.add(Interaction(user_id=guest.id, kind="inasistencia", data={"codigo": booking.code}))
        self.db.commit()
        return row(booking)
