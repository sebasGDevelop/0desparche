from sqlalchemy import JSON, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Establishment(Base):
    __tablename__ = "establecimientos"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    zone: Mapped[str] = mapped_column(String(60))
    address: Mapped[str] = mapped_column(String(160))
    phone: Mapped[str] = mapped_column(String(30), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    commission_rate: Mapped[float] = mapped_column(Float, default=0.1)

    experiences: Mapped[list["Experience"]] = relationship(back_populates="establishment")


class Experience(Base):
    __tablename__ = "experiencias"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    establishment_id: Mapped[int] = mapped_column(ForeignKey("establecimientos.id"))
    title: Mapped[str] = mapped_column(String(120))
    tagline: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(40), index=True)
    vibe: Mapped[str] = mapped_column(String(40))
    effort: Mapped[str] = mapped_column(String(10), default="bajo")
    status: Mapped[str] = mapped_column(String(12), default="publicado", index=True)
    companions: Mapped[list[str]] = mapped_column(JSON, default=list)
    includes: Mapped[list[str]] = mapped_column(JSON, default=list)
    price: Mapped[int] = mapped_column(Integer)
    duration_min: Mapped[int] = mapped_column(Integer)
    capacity: Mapped[int] = mapped_column(Integer)
    min_people: Mapped[int] = mapped_column(Integer, default=1)
    max_people: Mapped[int] = mapped_column(Integer, default=8)
    times: Mapped[list[str]] = mapped_column(JSON, default=list)
    weekdays: Mapped[list[int]] = mapped_column(JSON, default=list)
    cover: Mapped[str] = mapped_column(String(40))
    photo: Mapped[str] = mapped_column(String(200), default="")
    photo_credit: Mapped[str] = mapped_column(String(200), default="")
    promo_percent: Mapped[int] = mapped_column(Integer, default=0)
    promo_label: Mapped[str] = mapped_column(String(80), default="")

    establishment: Mapped[Establishment] = relationship(back_populates="experiences", lazy="joined")
