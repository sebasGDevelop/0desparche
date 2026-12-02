from datetime import date, datetime, timedelta, timezone

BOGOTA = timezone(timedelta(hours=-5), "America/Bogota")


def now() -> datetime:
    return datetime.now(BOGOTA)


def today() -> date:
    return now().date()


def starts_at(day: date, time: str) -> datetime:
    hour, minute = (int(p) for p in time.split(":"))
    return datetime(day.year, day.month, day.day, hour, minute, tzinfo=BOGOTA)
