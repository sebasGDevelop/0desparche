from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://desparche:desparche@localhost:5432/desparche"
    jwt_secret: str = "cambia-esta-clave-en-produccion"
    jwt_minutes: int = 60 * 24 * 7
    cors_origins: str = "http://localhost:5173"
    web_dist: str = ""
    seed_on_start: bool = True
    points_per_visit: int = 40
    cancel_hours: int = 24

    @property
    def sqlalchemy_url(self) -> str:
        url = self.database_url
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+psycopg://", 1)
        if url.startswith("postgresql://"):
            return url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url

    @property
    def origins(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
