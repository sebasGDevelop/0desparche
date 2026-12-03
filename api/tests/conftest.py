import os
import tempfile

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def camila(client):
    response = client.post("/api/auth/entrar", json={"email": "camila@0desparche.co", "password": "desparche123"})
    return {"Authorization": f"Bearer {response.json()['token']}"}


@pytest.fixture
def laura(client):
    response = client.post("/api/auth/entrar", json={"email": "laura@barrovivo.co", "password": "aliado123"})
    return {"Authorization": f"Bearer {response.json()['token']}"}


@pytest.fixture
def admin(client):
    response = client.post("/api/auth/entrar", json={"email": "admin@0desparche.co", "password": "admin123"})
    return {"Authorization": f"Bearer {response.json()['token']}"}
