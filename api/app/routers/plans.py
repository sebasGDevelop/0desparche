from fastapi import APIRouter

from app.routers.deps import CurrentUser, Db
from app.schemas.experience import ManagedPlan, PlanIn, PlanStatusIn
from app.services.plans import PlanService

router = APIRouter(tags=["planes del aliado"])


@router.get("/api/aliado/planes", response_model=list[ManagedPlan])
def mine(user: CurrentUser, db: Db) -> list[ManagedPlan]:
    return PlanService(db).mine(user)


@router.post("/api/aliado/planes", response_model=ManagedPlan, status_code=201)
def create(data: PlanIn, user: CurrentUser, db: Db) -> ManagedPlan:
    return PlanService(db).create(user, data)


@router.put("/api/aliado/planes/{plan_id}", response_model=ManagedPlan)
def update(plan_id: int, data: PlanIn, user: CurrentUser, db: Db) -> ManagedPlan:
    return PlanService(db).update(user, plan_id, data)


@router.get("/api/admin/planes", response_model=list[ManagedPlan])
def catalog(user: CurrentUser, db: Db) -> list[ManagedPlan]:
    return PlanService(db).catalog(user)


@router.put("/api/admin/planes/{plan_id}/estado", response_model=ManagedPlan)
def set_status(plan_id: int, data: PlanStatusIn, user: CurrentUser, db: Db) -> ManagedPlan:
    return PlanService(db).set_status(user, plan_id, data.status)
