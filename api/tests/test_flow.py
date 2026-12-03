from datetime import timedelta

from app.core import clock


def next_open_day(client, slug):
    for offset in range(2, 14):
        day = (clock.today() + timedelta(days=offset)).isoformat()
        body = client.get(f"/api/planes/{slug}/disponibilidad?dia={day}").json()
        if body["open"]:
            return day, body["slots"][0]["time"]
    raise AssertionError("sin cupos")


def register(client, email):
    return client.post(
        "/api/auth/registro",
        json={"name": "Daniel Rojas", "email": email, "phone": "3001234567", "password": "secreto1", "consent": True},
    )


def test_register_requires_consent(client):
    response = client.post(
        "/api/auth/registro",
        json={"name": "Ana", "email": "ana@correo.co", "phone": "3001234567", "password": "secreto1", "consent": False},
    )
    assert response.status_code == 400


def test_duplicate_email_is_rejected(client):
    assert register(client, "doble@correo.co").status_code == 201
    assert register(client, "doble@correo.co").status_code == 409


def test_booking_requires_login(client):
    response = client.post("/api/reservas", json={"experience_id": 1, "day": "2030-01-01", "time": "10:00", "people": 2})
    assert response.status_code == 401


def test_full_booking_flow(client):
    token = register(client, "daniel@correo.co").json()["token"]
    headers = {"Authorization": f"Bearer {token}"}
    plan = client.get("/api/planes/cata-cafe-origen").json()
    day, time = next_open_day(client, "cata-cafe-origen")
    created = client.post(
        "/api/reservas",
        headers=headers,
        json={"experience_id": plan["id"], "day": day, "time": time, "people": 2},
    )
    assert created.status_code == 201
    booking = created.json()
    assert booking["total"] == plan["final_price"] * 2
    assert booking["status"] == "confirmada"
    assert booking["can_cancel"] is True
    cancelled = client.post(f"/api/reservas/{booking['code']}/cancelar", headers=headers).json()
    assert cancelled["status"] == "cancelada"


def test_people_limits_are_enforced(client, camila):
    plan = client.get("/api/planes/escape-room-archivo").json()
    day, time = next_open_day(client, "escape-room-archivo")
    response = client.post(
        "/api/reservas", headers=camila, json={"experience_id": plan["id"], "day": day, "time": time, "people": 1}
    )
    assert response.status_code == 400


def test_partner_checkin_awards_points_and_commission(client, camila, laura):
    bookings = client.get("/api/reservas", headers=camila).json()
    today = next(b for b in bookings if b["day"] == clock.today().isoformat() and b["status"] == "confirmada")
    points_before = client.get("/api/yo", headers=camila).json()["points"]
    pending_before = client.get("/api/aliado/resumen", headers=laura).json()["commission_pending"]
    result = client.post("/api/aliado/asistencia", headers=laura, json={"code": today["code"]})
    assert result.status_code == 200
    assert client.get("/api/yo", headers=camila).json()["points"] == points_before + 40
    pending_after = client.get("/api/aliado/resumen", headers=laura).json()["commission_pending"]
    assert pending_after == pending_before + result.json()["commission"]
    again = client.post("/api/aliado/asistencia", headers=laura, json={"code": today["code"]})
    assert again.status_code == 409


def test_users_cannot_open_partner_panel(client, camila):
    assert client.get("/api/aliado/resumen", headers=camila).status_code == 403


def test_review_only_after_attending(client, camila):
    bookings = client.get("/api/reservas", headers=camila).json()
    pending = next(b for b in bookings if b["can_review"])
    response = client.post(f"/api/reservas/{pending['code']}/resena", headers=camila, json={"rating": 5, "comment": "Top"})
    assert response.status_code == 200
    assert response.json()["can_review"] is False
    upcoming = next(b for b in bookings if b["status"] == "confirmada")
    blocked = client.post(f"/api/reservas/{upcoming['code']}/resena", headers=camila, json={"rating": 4})
    assert blocked.status_code == 403


def test_redeem_reward_and_use_coupon(client, camila):
    rewards = client.post("/api/yo/puntos/descuento-10", headers=camila).json()
    coupon = rewards["coupons"][0]["code"]
    plan = client.get("/api/planes/taller-terrarios").json()
    day, time = next_open_day(client, "taller-terrarios")
    booking = client.post(
        "/api/reservas",
        headers=camila,
        json={"experience_id": plan["id"], "day": day, "time": time, "people": 2, "coupon": coupon},
    ).json()
    assert booking["total"] < plan["final_price"] * 2


def test_favorites_toggle(client, camila):
    assert 3 in client.put("/api/yo/favoritos/3", headers=camila).json()
    assert 3 not in client.delete("/api/yo/favoritos/3", headers=camila).json()


def test_export_and_erase_personal_data(client):
    token = register(client, "borrar@correo.co").json()["token"]
    headers = {"Authorization": f"Bearer {token}"}
    data = client.get("/api/yo/datos", headers=headers).json()
    assert data["perfil"]["email"] == "borrar@correo.co"
    assert client.delete("/api/yo", headers=headers).status_code == 204
    assert client.get("/api/yo", headers=headers).status_code == 401
