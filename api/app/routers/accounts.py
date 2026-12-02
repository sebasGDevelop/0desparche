from fastapi import APIRouter, Response

from app.routers.deps import CurrentUser, Db
from app.schemas.user import LoginIn, RegisterIn, TokenOut, UserOut
from app.services.accounts import AccountService, user_out

router = APIRouter(prefix="/api", tags=["cuenta"])


@router.post("/auth/registro", response_model=TokenOut, status_code=201)
def register(data: RegisterIn, db: Db) -> TokenOut:
    return AccountService(db).register(data)


@router.post("/auth/entrar", response_model=TokenOut)
def login(data: LoginIn, db: Db) -> TokenOut:
    return AccountService(db).login(data)


@router.get("/yo", response_model=UserOut)
def me(user: CurrentUser) -> UserOut:
    return user_out(user)


@router.get("/yo/datos")
def export(user: CurrentUser, db: Db) -> dict:
    return AccountService(db).export(user)


@router.delete("/yo", status_code=204)
def erase(user: CurrentUser, db: Db) -> Response:
    AccountService(db).erase(user)
    return Response(status_code=204)


@router.get("/yo/favoritos", response_model=list[int])
def favorites(user: CurrentUser, db: Db) -> list[int]:
    return AccountService(db).favorites(user)


@router.put("/yo/favoritos/{experience_id}", response_model=list[int])
def add_favorite(experience_id: int, user: CurrentUser, db: Db) -> list[int]:
    return AccountService(db).set_favorite(user, experience_id, True)


@router.delete("/yo/favoritos/{experience_id}", response_model=list[int])
def remove_favorite(experience_id: int, user: CurrentUser, db: Db) -> list[int]:
    return AccountService(db).set_favorite(user, experience_id, False)


@router.get("/yo/puntos")
def rewards(user: CurrentUser, db: Db) -> dict:
    return AccountService(db).rewards(user)


@router.post("/yo/puntos/{key}")
def redeem(key: str, user: CurrentUser, db: Db) -> dict:
    return AccountService(db).redeem(user, key)
