from typing import Annotated

from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_token
from app.models import User
from app.services.accounts import AccountService
from app.services.errors import Unauthorized

Db = Annotated[Session, Depends(get_db)]


def current_user(db: Db, authorization: Annotated[str | None, Header()] = None) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise Unauthorized("Entra a tu cuenta para continuar")
    payload = decode_token(authorization.split(" ", 1)[1])
    if payload is None:
        raise Unauthorized("Tu sesión expiró, entra de nuevo")
    return AccountService(db).get(int(payload["sub"]))


def optional_user(db: Db, authorization: Annotated[str | None, Header()] = None) -> User | None:
    if not authorization:
        return None
    try:
        return current_user(db, authorization)
    except Unauthorized:
        return None


CurrentUser = Annotated[User, Depends(current_user)]
OptionalUser = Annotated[User | None, Depends(optional_user)]
