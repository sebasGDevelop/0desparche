from fastapi import APIRouter

from app.routers.deps import CurrentUser, Db
from app.schemas.booking import CheckinIn, CheckinOut
from app.schemas.partner import PartnerBooking, PartnerSummary
from app.services.partner import PartnerService

router = APIRouter(prefix="/api/aliado", tags=["aliado"])


@router.get("/resumen", response_model=PartnerSummary)
def summary(user: CurrentUser, db: Db) -> PartnerSummary:
    return PartnerService(db).summary(user)


@router.post("/asistencia", response_model=CheckinOut)
def checkin(data: CheckinIn, user: CurrentUser, db: Db) -> CheckinOut:
    return PartnerService(db).checkin(user, data.code)


@router.post("/inasistencia", response_model=PartnerBooking)
def no_show(data: CheckinIn, user: CurrentUser, db: Db) -> PartnerBooking:
    return PartnerService(db).no_show(user, data.code)
