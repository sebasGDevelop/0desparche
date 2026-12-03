PLAN = {
    "title": "Pintura en cerámica",
    "tagline": "Pinta tu propia taza",
    "description": "Una tarde tranquila pintando cerámica.",
    "category": "Talleres",
    "vibe": "tranquilo",
    "effort": "bajo",
    "companions": ["pareja", "parche"],
    "includes": ["Pinturas", "Horneado"],
    "price": 45000,
    "duration_min": 90,
    "capacity": 10,
    "min_people": 1,
    "max_people": 6,
    "times": ["15:00"],
    "weekdays": [0, 1, 2, 3, 4, 5, 6],
    "promo_percent": 0,
    "promo_label": "",
}


def test_partner_creates_plan_that_waits_for_approval(client, laura, admin):
    created = client.post("/api/aliado/planes", headers=laura, json=PLAN)
    assert created.status_code == 201
    plan = created.json()
    assert plan["status"] == "pendiente"
    assert client.get(f"/api/planes/{plan['slug']}").status_code == 404
    pending = [p for p in client.get("/api/admin/planes", headers=admin).json() if p["status"] == "pendiente"]
    assert plan["id"] in {p["id"] for p in pending}
    approved = client.put(f"/api/admin/planes/{plan['id']}/estado", headers=admin, json={"status": "publicado"})
    assert approved.json()["status"] == "publicado"
    assert client.get(f"/api/planes/{plan['slug']}").status_code == 200


def test_partner_edits_price_capacity_and_promo(client, laura):
    mine = client.get("/api/aliado/planes", headers=laura).json()
    target = next(p for p in mine if p["slug"] == "taller-ceramica-torno")
    body = {k: target[k] for k in PLAN}
    body.update(price=90000, capacity=12, promo_percent=20, promo_label="Mes de la cerámica")
    updated = client.put(f"/api/aliado/planes/{target['id']}", headers=laura, json=body)
    assert updated.status_code == 200
    detail = client.get("/api/planes/taller-ceramica-torno").json()
    assert detail["final_price"] == 72000
    assert detail["promo_label"] == "Mes de la cerámica"


def test_partner_cannot_edit_other_business_plan(client, laura):
    other = client.get("/api/planes/cata-cafe-origen").json()
    body = dict(PLAN)
    assert client.put(f"/api/aliado/planes/{other['id']}", headers=laura, json=body).status_code == 404


def test_hidden_plan_leaves_catalog(client, admin):
    plans = client.get("/api/admin/planes", headers=admin).json()
    target = next(p for p in plans if p["slug"] == "karaoke-cabina")
    client.put(f"/api/admin/planes/{target['id']}/estado", headers=admin, json={"status": "oculto"})
    assert "karaoke-cabina" not in {p["slug"] for p in client.get("/api/planes").json()}
    client.put(f"/api/admin/planes/{target['id']}/estado", headers=admin, json={"status": "publicado"})


def test_only_admin_curates(client, camila, laura):
    assert client.get("/api/admin/planes", headers=camila).status_code == 403
    assert client.get("/api/admin/planes", headers=laura).status_code == 403
    assert client.get("/api/aliado/planes", headers=camila).status_code == 403
