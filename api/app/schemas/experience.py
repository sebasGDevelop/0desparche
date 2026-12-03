from typing import Literal

from pydantic import BaseModel, Field


class ExperienceCard(BaseModel):
    id: int
    slug: str
    title: str
    tagline: str
    category: str
    vibe: str
    effort: str
    companions: list[str]
    price: int
    final_price: int
    promo_percent: int
    promo_label: str
    duration_min: int
    zone: str
    place: str
    lat: float
    lng: float
    cover: str
    photo: str
    rating: float
    review_count: int


class ReviewOut(BaseModel):
    id: int
    author: str
    rating: int
    comment: str
    created_at: str
    verified: bool


class ExperienceDetail(ExperienceCard):
    description: str
    includes: list[str]
    address: str
    times: list[str]
    weekdays: list[int]
    min_people: int
    max_people: int
    photo_credit: str
    cancel_hours: int
    reviews: list[ReviewOut]


class Slot(BaseModel):
    time: str
    spots: int


class Availability(BaseModel):
    day: str
    open: bool
    slots: list[Slot]


class Recommendation(BaseModel):
    plans: list[ExperienceCard]
    relaxed: bool
    note: str


class PlanIn(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    tagline: str = Field(min_length=3, max_length=200)
    description: str = Field(default="", max_length=2000)
    category: str = Field(min_length=3, max_length=40)
    vibe: str = Field(min_length=3, max_length=40)
    effort: Literal["bajo", "medio", "alto"] = "bajo"
    companions: list[Literal["solo", "pareja", "parche", "familia"]] = Field(min_length=1)
    includes: list[str] = Field(default_factory=list)
    price: int = Field(ge=0, le=2_000_000)
    duration_min: int = Field(ge=15, le=720)
    capacity: int = Field(ge=1, le=500)
    min_people: int = Field(default=1, ge=1, le=50)
    max_people: int = Field(default=8, ge=1, le=100)
    times: list[str] = Field(min_length=1)
    weekdays: list[int] = Field(min_length=1)
    promo_percent: int = Field(default=0, ge=0, le=70)
    promo_label: str = Field(default="", max_length=80)


class ManagedPlan(PlanIn):
    id: int
    slug: str
    status: str
    place: str
    zone: str
    cover: str


class PlanStatusIn(BaseModel):
    status: Literal["publicado", "pendiente", "oculto"]
