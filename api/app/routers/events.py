from fastapi import APIRouter, Response
from pydantic import BaseModel, Field

from app.models import Interaction
from app.routers.deps import Db, OptionalUser

router = APIRouter(prefix="/api/eventos", tags=["eventos"])

ALLOWED = {"vista_plan", "favorito", "compartir", "ruleta", "filtro"}


class EventIn(BaseModel):
    kind: str = Field(max_length=30)
    data: dict = Field(default_factory=dict)


@router.post("", status_code=204)
def track(event: EventIn, db: Db, user: OptionalUser) -> Response:
    if event.kind in ALLOWED:
        db.add(Interaction(user_id=user.id if user else None, kind=event.kind, data=event.data))
        db.commit()
    return Response(status_code=204)
