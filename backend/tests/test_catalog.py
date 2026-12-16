from app.schemas import EpistemicType, LayerCategory, LayerStatus
from app.services.catalog_service import get_layer_available_dates, get_layer_by_id, get_layer_catalog, get_provenance_record


def test_catalog_covers_all_five_categories():
    layers = get_layer_catalog()
    categories = {l.category for l in layers}
    assert LayerCategory.VEGETATION_LAND in categories
    assert LayerCategory.ATMOSPHERE in categories
    assert LayerCategory.OCEANS_WATER in categories
    assert LayerCategory.CRYOSPHERE in categories
    assert LayerCategory.GLOBAL_CLIMATE in categories


def test_catalog_has_explicit_epistemic_classification_and_units():
    layers = get_layer_catalog()
    assert len(layers) >= 14
    for layer in layers:
        assert layer.units.strip() != ""
        assert layer.source.strip() != ""
        assert layer.epistemic_type in set(EpistemicType)
        assert layer.provenance_url.startswith("http")


def test_default_sea_ice_opacity_is_sixty_percent():
    ice = get_layer_by_id("arctic_sea_ice")
    assert ice is not None
    assert abs(ice.default_opacity - 0.60) < 1e-6


def test_gee_and_cds_report_honest_integration_status_without_credentials():
    gee_layer = get_layer_by_id("hansen_forest_loss_gee")
    assert gee_layer is not None
    assert gee_layer.status == LayerStatus.INTEGRATION_REQUIRED
    assert gee_layer.integration_requirement is not None


def test_availability_dates_reflect_real_dataset_cadence():
    gistemp_dates, gistemp_cadence = get_layer_available_dates("gistemp_surface_temp_anomaly")
    assert gistemp_cadence == 30
    assert len(gistemp_dates) > 1600  # 1880..2026 monthly
    assert gistemp_dates[0].startswith("1880")

    ndvi_dates, ndvi_cadence = get_layer_available_dates("ndvi_modis")
    assert ndvi_cadence == 16
    assert len(ndvi_dates) > 100
    assert ndvi_dates[0].startswith("2000")


def test_provenance_records_exist_for_catalog_layers():
    for layer in get_layer_catalog():
        prov = get_provenance_record(layer.provenance_id)
        assert prov is not None
        assert prov.units == layer.units
        assert prov.provider == layer.source
