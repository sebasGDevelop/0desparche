from datetime import date

from pydantic import BaseModel, Field

from app.schemas.experience import ExperienceCard


class BookingIn(BaseModel):
    experience_id: int
    day: date
    time: str = Field(pattern=r"^\d{2}:\d{2}$")
    people: int = Field(ge=1, le=20)
    coupon: str | None = None


class BookingOut(BaseModel):
    id: int
    code: str
    day: str
    time: str
    people: int
    unit_price: int
    total: int
    status: str
    can_cancel: bool
    can_review: bool
    experience: ExperienceCard


class CheckinIn(BaseModel):
    code: str = Field(min_length=4, max_length=10)


class CheckinOut(BaseModel):
    code: str
    guest: str
    people: int
    experience: str
    points: int
    commission: int


class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(default="", max_length=500)
