import json
from datetime import timedelta
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core import clock
from app.core.security import hash_password
from app.models import Attendance, Booking, Commission, Establishment, Experience, Review, User
from app.services.catalog import final_price

DATA = Path(__file__).with_name("plans.json")

DEMO_USER = {"name": "Camila Torres", "email": "camila@0desparche.co", "password": "desparche123"}
DEMO_PARTNER = {"name": "Laura Méndez", "email": "laura@barrovivo.co", "password": "aliado123"}
DEMO_ADMIN = {"name": "Equipo 0desparche", "email": "admin@0desparche.co", "password": "admin123"}


def load() -> dict:
    return json.loads(DATA.read_text(encoding="utf-8"))


def make_user(db: Session, name: str, email: str, password: str, code: str, **extra) -> User:
    user = User(
        name=name,
        email=email,
        phone="300 000 0000",
        password_hash=hash_password(password),
        referral_code=code,
        consent_at=clock.now(),
        **extra,
    )
    db.add(user)
    db.flush()
    return user


def book(db: Session, user: User, experience: Experience, offset: int, time: str, people: int, status: str) -> Booking:
    unit = final_price(experience)
    booking = Booking(
        code=f"D{experience.id:02d}{user.id:02d}{abs(offset):02d}"[:6],
        user_id=user.id,
        experience_id=experience.id,
        day=clock.today() + timedelta(days=offset),
        time=time,
        people=people,
        unit_price=unit,
        total=unit * people,
        status=status,
    )
    db.add(booking)
    db.flush()
    if status == "asistida":
        rate = experience.establishment.commission_rate
        db.add(Attendance(booking_id=booking.id, points=40))
        db.add(
            Commission(
                establishment_id=experience.establishment_id,
                booking_id=booking.id,
                amount=int(round(booking.total * rate)),
                status="pagada" if offset < -14 else "pendiente",
            )
        )
    return booking


def seed(db: Session) -> bool:
    if db.scalar(select(func.count(Experience.id))):
        return False
    data = load()
    by_slug: dict[str, Experience] = {}
    places: dict[str, Establishment] = {}
    for item in data["establishments"]:
        experiences = item.pop("experiences")
        key = item.pop("key")
        place = Establishment(**item)
        db.add(place)
        db.flush()
        places[key] = place
        for exp in experiences:
            experience = Experience(establishment_id=place.id, **exp)
            experience.establishment = place
            db.add(experience)
            db.flush()
            by_slug[experience.slug] = experience

    camila = make_user(db, DEMO_USER["name"], DEMO_USER["email"], DEMO_USER["password"], "CAMILA", points=120)
    laura = make_user(
        db,
        DEMO_PARTNER["name"],
        DEMO_PARTNER["email"],
        DEMO_PARTNER["password"],
        "LAURAM",
        role="partner",
        establishment_id=places["barro-vivo"].id,
    )
    del laura
    make_user(db, DEMO_ADMIN["name"], DEMO_ADMIN["email"], DEMO_ADMIN["password"], "EQUIPO", role="admin")

    reviewers: dict[str, User] = {}
    for index, (slug, rating, author, comment) in enumerate(data["reviews"]):
        if author not in reviewers:
            reviewers[author] = make_user(db, author, f"comunidad{index}@0desparche.co", "comunidad", f"COM{index:03d}")
        db.add(
            Review(
                user_id=reviewers[author].id,
                experience_id=by_slug[slug].id,
                rating=rating,
                comment=comment,
                author_name=author,
                created_at=clock.now() - timedelta(days=3 + index),
            )
        )

    ceramica = by_slug["taller-ceramica-torno"]
    guests = list(reviewers.values())
    book(db, camila, by_slug["escape-room-archivo"], -9, "18:00", 4, "asistida")
    book(db, camila, by_slug["recorrido-grafiti"], -21, "10:00", 2, "asistida")
    book(db, camila, ceramica, 0, ceramica.times[-1], 2, "confirmada")
    book(db, camila, by_slug["cine-terraza"], 5, "19:30", 2, "confirmada")
    book(db, guests[0], ceramica, -2, "15:00", 3, "asistida")
    book(db, guests[1], ceramica, -6, "10:00", 2, "asistida")
    book(db, guests[2], ceramica, -18, "18:30", 4, "asistida")
    book(db, guests[3], ceramica, -25, "15:00", 2, "asistida")
    book(db, guests[4], ceramica, 0, ceramica.times[0], 2, "confirmada")
    book(db, guests[5], ceramica, 3, "15:00", 5, "confirmada")
    db.add(
        Review(
            user_id=camila.id,
            experience_id=by_slug["recorrido-grafiti"].id,
            booking_id=db.scalar(
                select(Booking.id).where(Booking.user_id == camila.id, Booking.experience_id == by_slug["recorrido-grafiti"].id)
            ),
            rating=5,
            comment="El artista nos contó cómo pintó el mural del colibrí. Muy recomendado.",
            author_name="Camila T.",
            created_at=clock.now() - timedelta(days=20),
        )
    )
    db.commit()
    return True
