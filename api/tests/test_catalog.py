from datetime import date, timedelta


def test_lists_all_plans(client):
    response = client.get("/api/planes")
    assert response.status_code == 200
    assert len(response.json()) == 16


def test_recommends_between_three_and_five_plans(client):
    for cuando in ("hoy", "finde", "semana"):
        response = client.get(f"/api/planes/recomendados?cuando={cuando}&con=pareja&presupuesto=60")
        plans = response.json()["plans"]
        assert 3 <= len(plans) <= 5


def test_recommendation_respects_budget_when_possible(client):
    body = client.get("/api/planes/recomendados?cuando=semana&con=parche&presupuesto=60").json()
    if not body["relaxed"]:
        assert all(p["final_price"] <= 60000 for p in body["plans"])


def test_detail_has_reviews_and_final_price(client):
    body = client.get("/api/planes/taller-ceramica-torno").json()
    assert body["final_price"] == 72000
    assert body["reviews"]
    assert body["rating"] > 0


def test_unknown_plan_returns_friendly_404(client):
    response = client.get("/api/planes/no-existe")
    assert response.status_code == 404
    assert "no existe" in response.json()["detail"]


def test_past_days_are_closed(client):
    yesterday = (date.today() - timedelta(days=2)).isoformat()
    body = client.get(f"/api/planes/cata-cafe-origen/disponibilidad?dia={yesterday}").json()
    assert body["open"] is False
