def test_cards_include_physical_effort(client):
    plans = client.get("/api/planes").json()
    assert {p["effort"] for p in plans} == {"bajo", "medio", "alto"}


def test_recommendation_prefers_chosen_zone(client):
    body = client.get("/api/planes/recomendados?cuando=semana&con=parche&presupuesto=libre&donde=usaquen").json()
    assert body["plans"][0]["zone"] == "Usaquén"


def test_recommendation_rejects_unknown_zone(client):
    response = client.get("/api/planes/recomendados?cuando=semana&con=parche&presupuesto=60&donde=marte")
    assert response.status_code == 422


def test_recommendation_learns_from_history(client, camila):
    body = client.get("/api/planes/recomendados?cuando=semana&con=pareja&presupuesto=libre", headers=camila).json()
    assert 3 <= len(body["plans"]) <= 5


def test_partner_marks_no_show_with_penalty(client, camila, laura):
    mine = {b["code"] for b in client.get("/api/reservas", headers=camila).json()}
    today = client.get("/api/aliado/resumen", headers=laura).json()["today"]
    target = next(b for b in today if b["status"] == "confirmada" and b["code"] not in mine)
    result = client.post("/api/aliado/inasistencia", headers=laura, json={"code": target["code"]})
    assert result.status_code == 200
    assert result.json()["status"] == "no_asistio"
    again = client.post("/api/aliado/inasistencia", headers=laura, json={"code": target["code"]})
    assert again.status_code == 409
    today = client.get("/api/aliado/resumen", headers=laura).json()["today"]
    assert next(b for b in today if b["code"] == target["code"])["status"] == "no_asistio"


def test_users_cannot_mark_no_show(client, camila):
    assert client.post("/api/aliado/inasistencia", headers=camila, json={"code": "ABCDEF"}).status_code == 403
