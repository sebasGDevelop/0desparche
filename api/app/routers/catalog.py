from datetime import date
from typing import Literal

from fastapi import APIRouter

from app.models import Interaction
from app.routers.deps import Db, OptionalUser
from app.schemas.experience import Availability, ExperienceCard, ExperienceDetail, Recommendation
from app.services.catalog import CatalogService

router = APIRouter(prefix="/api/planes", tags=["planes"])


@router.get("", response_model=list[ExperienceCard])
def list_plans(db: Db) -> list[ExperienceCard]:
    return CatalogService(db).cards()


@router.get("/recomendados", response_model=Recommendation)
def recommend(
    db: Db,
    user: OptionalUser,
    cuando: Literal["hoy", "finde", "semana"] = "semana",
    con: Literal["solo", "pareja", "parche", "familia", "cualquiera"] = "cualquiera",
    presupuesto: Literal["30", "60", "100", "libre"] = "libre",
    donde: Literal["cualquiera", "chapinero", "teusaquillo", "centro", "usaquen"] = "cualquiera",
) -> Recommendation:
    result = CatalogService(db).recommend(cuando, con, presupuesto, donde, user.id if user else None)
    db.add(
        Interaction(
            user_id=user.id if user else None,
            kind="busqueda",
            data={"cuando": cuando, "con": con, "presupuesto": presupuesto, "donde": donde, "resultados": len(result.plans)},
        )
    )
    db.commit()
    return result


@router.get("/{slug}", response_model=ExperienceDetail)
def detail(slug: str, db: Db) -> ExperienceDetail:
    return CatalogService(db).detail(slug)


@router.get("/{slug}/disponibilidad", response_model=Availability)
def availability(slug: str, db: Db, dia: date) -> Availability:
    return CatalogService(db).availability(slug, dia)
