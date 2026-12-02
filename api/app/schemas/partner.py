from pydantic import BaseModel


class PartnerBooking(BaseModel):
    code: str
    guest: str
    experience: str
    day: str
    time: str
    people: int
    total: int
    status: str


class PartnerSummary(BaseModel):
    establishment: str
    zone: str
    commission_rate: float
    visits: int
    guests: int
    revenue: int
    commission_pending: int
    commission_paid: int
    today: list[PartnerBooking]
    upcoming: list[PartnerBooking]
    recent: list[PartnerBooking]
