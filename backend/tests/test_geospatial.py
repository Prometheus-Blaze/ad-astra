import io
import numpy as np
from PIL import Image

from app.services.gibs_service import load_gibs_capabilities, resolve_gibs_date
from app.services.integrations_service import compute_gee_ndvi_tile_url
from app.services.raster_engine import (
    compute_netcdf_comparison_stats,
    extract_netcdf_point_timeseries,
    render_netcdf_difference_tile,
    render_netcdf_tile,
    tile_xy_to_lat_lon_grid,
)
from app.services.timeseries_service import compare_layer_dates


def test_tile_coordinate_transformation_bounds():
    lats, lons = tile_xy_to_lat_lon_grid(z=0, x=0, y=0, size=256)
    assert lats.shape == (256,)
    assert lons.shape == (256,)
    assert lons[0] > -180.0 and lons[-1] < 180.0
    assert lats[0] > 80.0 and lats[-1] < -80.0


def test_gistemp_netcdf_tile_rendering_and_palette_remap():
    png_a, actual_a = render_netcdf_tile("gistemp_surface_temp_anomaly", z=1, x=0, y=0, requested_date="2023-07-15", palette_id="diverging_thermal")
    png_b, actual_b = render_netcdf_tile("gistemp_surface_temp_anomaly", z=1, x=0, y=0, requested_date="2023-07-15", palette_id="inferno_warm")
    assert actual_a == "2023-07-01"
    assert actual_b == "2023-07-01"
    img_a = Image.open(io.BytesIO(png_a))
    img_b = Image.open(io.BytesIO(png_b))
    assert img_a.size == (256, 256)
    assert img_a.mode == "RGBA"
    # Verify palette swap genuinely changed rendered pixel RGBs without changing date
    assert not np.array_equal(np.asarray(img_a), np.asarray(img_b))


def test_gistemp_difference_tile_and_comparison_stats():
    stats = compute_netcdf_comparison_stats("gistemp_surface_temp_anomaly", "1950-01-01", "2023-01-01")
    assert stats["mean_a"] is not None
    assert stats["mean_b"] is not None
    assert stats["mean_b"] > stats["mean_a"]  # Real global warming signal 1950 -> 2023
    assert stats["absolute_change"] > 0.5

    diff_png, act_a, act_b = render_netcdf_difference_tile("gistemp_surface_temp_anomaly", z=1, x=1, y=0, date_a="1950-01-01", date_b="2023-01-01")
    assert act_a == "1950-01-01"
    assert act_b == "2023-01-01"
    assert Image.open(io.BytesIO(diff_png)).size == (256, 256)


def test_nsidc_sea_ice_comparison_computes_real_area_delta():
    comp = compare_layer_dates("arctic_sea_ice", "2005-09-15", "2024-09-15", region_id="arctic_ocean")
    assert comp.area_a_km2 is not None and comp.area_b_km2 is not None
    assert comp.area_a_km2 > comp.area_b_km2  # September Arctic sea ice declined since 2005
    assert comp.area_change_km2 < 0


def test_netcdf_point_timeseries_extraction():
    pts_lon, rng_lon = extract_netcdf_point_timeseries("gistemp_surface_temp_anomaly", lat=51.5, lon=-0.1, annual_mean=True)
    assert len(pts_lon) >= 140
    assert rng_lon.startswith("1880")

    pts_arc, rng_arc = extract_netcdf_point_timeseries("gistemp_surface_temp_anomaly", lat=68.0, lon=-140.0, annual_mean=True)
    assert len(pts_arc) >= 130
    assert int(rng_arc[:4]) <= 1890


def test_gibs_date_resolution_snaps_to_real_cadence():
    specs = load_gibs_capabilities()
    spec = specs["MODIS_Terra_L3_NDVI_16Day"]
    resolved, _ = resolve_gibs_date(spec, "2020-05-10")
    assert len(resolved) == 10
    assert resolved.startswith("2020-05-")


def test_ndvi_gee_connector_honestly_reports_missing_credentials():
    res = compute_gee_ndvi_tile_url("2024-01-01", "2024-06-01")
    assert res["ok"] is False
    assert "NIR" in res["formula"] and "Red" in res["formula"]


def test_gibs_colormap_remapper_boosts_gas_contrast():
    from app.services.gibs_service import _remap_gibs_tile_cached

    # Synthetic 256x256 tile painted with narrow official AIRS CH4 RGB strip ([142,38,53]..[212,70,74]) + transparent border
    synthetic = np.zeros((256, 256, 4), dtype=np.uint8)
    synthetic[:128, :, :3] = [142, 38, 53]
    synthetic[128:220, :, :3] = [212, 70, 74]
    synthetic[:220, :, 3] = 255
    buf = io.BytesIO()
    Image.fromarray(synthetic, mode="RGBA").save(buf, format="PNG")

    remapped = _remap_gibs_tile_cached(
        buf.getvalue(),
        "AIRS_L3_Methane_400hPa_Volume_Mixing_Ratio_Monthly_Day",
        "gas_spectrum",
    )
    arr = np.asarray(Image.open(io.BytesIO(remapped)))
    # Transparent pixels remain transparent while narrow CH4 values stretch across distinct vivid colors
    assert np.all(arr[225:, :, 3] == 0)
    assert np.linalg.norm(arr[10, 10, :3].astype(float) - arr[150, 10, :3].astype(float)) > 80.0
