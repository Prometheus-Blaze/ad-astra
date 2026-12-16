from fastapi.testclient import TestClient

from app.db.session import init_db
from app.main import app

init_db()
client = TestClient(app)


def test_health_and_integrations():
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "healthy"
    assert body["dependencies"]["nasa_gibs_catalog"]["layers_indexed"] > 500

    ri = client.get("/api/v1/integrations/status")
    assert ri.status_code == 200
    assert "authenticated_providers" in ri.json()


def test_layers_tiles_timeseries_and_compare_endpoints():
    rl = client.get("/api/v1/layers")
    assert rl.status_code == 200
    layers = rl.json()
    assert any(l["id"] == "ndvi_modis" for l in layers)

    ra = client.get("/api/v1/layers/gistemp_surface_temp_anomaly/availability")
    assert ra.status_code == 200
    assert len(ra.json()["available_dates"]) > 1000

    rt = client.get("/api/v1/layers/gistemp_surface_temp_anomaly/tiles/1/0/0?date=2023-07-01")
    assert rt.status_code == 200
    assert rt.headers["content-type"] == "image/png"
    assert rt.headers["x-actual-observation-date"] == "2023-07-01"

    rc = client.get("/api/v1/layers/gistemp_surface_temp_anomaly/compare?date_a=1960-01-01&date_b=2023-01-01")
    assert rc.status_code == 200
    assert rc.json()["absolute_change"] > 0.4

    rts = client.get("/api/v1/layers/atmospheric_co2/timeseries")
    assert rts.status_code == 200
    assert len(rts.json()["points"]) > 400


def test_paleo_regions_provenance_and_scenario_api():
    rp = client.get("/api/v1/paleo/periods")
    assert rp.status_code == 200
    assert len(rp.json()) >= 7

    rp_tile = client.get("/api/v1/paleo/periods/mid_pliocene/terrain-tiles/1/1/0")
    assert rp_tile.status_code == 200
    assert rp_tile.headers["content-type"] == "image/png"
    assert rp_tile.headers["x-epistemic-type"] == "RECONSTRUCTED"

    rr = client.get("/api/v1/regions")
    assert rr.status_code == 200
    assert len(rr.json()) >= 6

    rprov = client.get("/api/v1/provenance/gistemp_v4")
    assert rprov.status_code == 200
    assert rprov.json()["epistemic_type"] == "OBSERVED"

    r_scen = client.post(
        "/api/v1/scenarios?sync=true",
        json={
            "name": "API Integration 50/50/50",
            "baseline_pathway": "ssp245",
            "start_year": 2025,
            "target_year": 2050,
            "end_year": 2100,
            "co2_reduction_pct": 50,
            "ch4_reduction_pct": 50,
            "forest_restoration_pct": 50,
            "ensemble_size": 25,
        },
    )
    assert r_scen.status_code == 201
    scen_id = r_scen.json()["id"]
    assert r_scen.json()["status"] == "completed"

    r_res = client.get(f"/api/v1/scenarios/{scen_id}/results")
    assert r_res.status_code == 200
    assert r_res.json()["results"]["summary"]["avoided_warming_end_c"] > 0.3

    r_tile = client.get(f"/api/v1/scenarios/{scen_id}/spatial-tiles/scenario/1/0/0?year=2100")
    assert r_tile.status_code == 200
    assert r_tile.headers["x-model-approximation"] == "Pattern-Scaled-From-FaIR-Global-Mean"
