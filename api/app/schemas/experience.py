from pydantic import BaseModel


class ExperienceCard(BaseModel):
    id: int
    slug: str
    title: str
    tagline: str
    category: str
    vibe: str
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
