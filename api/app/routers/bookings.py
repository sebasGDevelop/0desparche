from fastapi import APIRouter

from app.routers.deps import CurrentUser, Db
from app.schemas.booking import BookingIn, BookingOut, ReviewIn
from app.services.bookings import BookingService

router = APIRouter(prefix="/api/reservas", tags=["reservas"])


@router.post("", response_model=BookingOut, status_code=201)
def create(data: BookingIn, user: CurrentUser, db: Db) -> BookingOut:
    return BookingService(db).create(user, data)


@router.get("", response_model=list[BookingOut])
def mine(user: CurrentUser, db: Db) -> list[BookingOut]:
    return BookingService(db).mine(user)


@router.get("/{code}", response_model=BookingOut)
def get(code: str, user: CurrentUser, db: Db) -> BookingOut:
    return BookingService(db).get(user, code)


@router.post("/{code}/cancelar", response_model=BookingOut)
def cancel(code: str, user: CurrentUser, db: Db) -> BookingOut:
    return BookingService(db).cancel(user, code)


@router.post("/{code}/resena", response_model=BookingOut)
def review(code: str, data: ReviewIn, user: CurrentUser, db: Db) -> BookingOut:
    return BookingService(db).review(user, code, data)
