import io
import numpy as np
from PIL import Image

from app.schemas import EpistemicType
from app.services.paleo_service import (
    get_epica_timeseries_bundle,
    get_paleo_coastlines_geojson,
    get_paleo_overlay_features,
    get_paleo_periods,
    render_paleo_terrain_tile,
)


def test_paleo_periods_and_ice_core_values():
    periods = get_paleo_periods()
    ids = {p.id for p in periods}
    assert {"mid_holocene", "lgm", "last_interglacial", "mid_pliocene", "early_eocene", "petm", "late_cretaceous"}.issubset(ids)

    lgm = next(p for p in periods if p.id == "lgm")
    assert lgm.co2_ppm is not None and 175.0 <= lgm.co2_ppm <= 205.0
    assert lgm.sea_level_m < -100.0
    assert lgm.epistemic_type == EpistemicType.RECONSTRUCTED

    # Deep time must honestly omit CH4 proxy rather than inventing values
    pliocene = next(p for p in periods if p.id == "mid_pliocene")
    assert pliocene.ch4_ppb is None


def test_epica_800kyr_icecore_bundle():
    bundle = get_epica_timeseries_bundle()
    assert len(bundle.co2_record) > 500
    assert len(bundle.ch4_record) > 1000
    assert len(bundle.temp_record) > 500
    assert max(p["age_ka"] for p in bundle.co2_record) > 750.0


def test_paleo_gplates_coastlines_and_overlays():
    cretaceous_geojson = get_paleo_coastlines_geojson("late_cretaceous")
    assert cretaceous_geojson["type"] == "FeatureCollection"
    assert len(cretaceous_geojson["features"]) > 20

    lgm_overlays = get_paleo_overlay_features("lgm")
    assert len(lgm_overlays["features"]) >= 2


def test_paleo_terrain_tiles_have_varied_biomes_and_bathymetry():
    for pid in ("mid_pliocene", "lgm", "late_cretaceous"):
        png_bytes = render_paleo_terrain_tile(pid, z=1, x=1, y=0)
        img = Image.open(io.BytesIO(png_bytes))
        assert img.size == (256, 256)
        arr = np.asarray(img)
        # Reconstructed continents & shelves must contain rich multi-channel terrain variation (never flat monotone)
        assert float(arr.std()) > 22.0
