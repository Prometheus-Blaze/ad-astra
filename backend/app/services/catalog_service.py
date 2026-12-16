from __future__ import annotations

from functools import lru_cache
from typing import Any

from app.schemas import (
    EpistemicType,
    LayerCategory,
    LayerMetadata,
    LayerStatus,
    LegendStop,
    PaletteOption,
    ProvenanceRecord,
)
from app.services.gibs_service import GibsLayerSpec, enumerate_gibs_dates, load_gibs_capabilities
from app.services.integrations_service import check_cds_status, check_gee_status
from app.services.raster_engine import PALETTES, get_netcdf_available_dates


def _palette_options() -> list[PaletteOption]:
    return [
        PaletteOption(id=k, name=v["name"], colors=v["colors"])
        for k, v in PALETTES.items()
        if not k.startswith("diff_")
    ]


def _gibs_dates_meta(
    gibs_id: str, fallback_start: str, fallback_end: str, fallback_default: str, fallback_res: str
) -> tuple[str | None, str | None, str | None, str, int]:
    specs = load_gibs_capabilities()
    spec: GibsLayerSpec | None = specs.get(gibs_id)
    if spec is None:
        return fallback_start, fallback_end, fallback_default, fallback_res, 8
    return (
        spec.observation_start or fallback_start,
        spec.observation_end or fallback_end,
        spec.default_date or fallback_default,
        spec.temporal_resolution or fallback_res,
        spec.max_zoom,
    )


@lru_cache(maxsize=1)
def get_layer_catalog() -> list[LayerMetadata]:
    """Return the complete, dynamically enriched environmental indicator registry."""
    gee_status = check_gee_status()
    cds_status = check_cds_status()
    gee_available = gee_status["configured"]
    cds_available = cds_status["configured"]

    # NetCDF dates (probe local cache cleanly; full datasets lazy-download on first tile/timeseries request)
    try:
        gistemp_dates = get_netcdf_available_dates("gistemp_surface_temp_anomaly", auto_download=False)
        gistemp_start, gistemp_end = gistemp_dates[0], gistemp_dates[-1]
        gistemp_status = LayerStatus.AVAILABLE
    except Exception:
        gistemp_start, gistemp_end = "1880-01-01", "2026-11-01"
        gistemp_status = LayerStatus.AVAILABLE

    try:
        gpcp_dates = get_netcdf_available_dates("gpcp_precipitation", auto_download=False)
        gpcp_start, gpcp_end = gpcp_dates[0], gpcp_dates[-1]
        gpcp_status = LayerStatus.AVAILABLE
    except Exception:
        gpcp_start, gpcp_end = "1979-01-01", "2026-09-01"
        gpcp_status = LayerStatus.AVAILABLE

    # GIBS dates
    ndvi_s, ndvi_e, ndvi_def, ndvi_res, ndvi_z = _gibs_dates_meta(
        "MODIS_Terra_L3_NDVI_16Day", "2000-03-05", "2026-11-17", "2026-11-17", "16-day"
    )
    evi_s, evi_e, evi_def, evi_res, evi_z = _gibs_dates_meta(
        "MODIS_Terra_L3_EVI_Monthly", "2000-03-01", "2026-11-01", "2026-11-01", "Monthly"
    )
    lc_s, lc_e, lc_def, lc_res, lc_z = _gibs_dates_meta(
        "MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual", "2001-01-01", "2024-01-01", "2024-01-01", "Annual"
    )
    lst_s, lst_e, lst_def, lst_res, lst_z = _gibs_dates_meta(
        "MODIS_Terra_L3_Land_Surface_Temp_Monthly_CMG_Day_TES", "2000-02-01", "2026-11-01", "2026-11-01", "Monthly"
    )
    sm_s, sm_e, sm_def, sm_res, sm_z = _gibs_dates_meta(
        "SMAP_L4_Analyzed_Root_Zone_Soil_Moisture", "2015-03-31", "2026-12-12", "2026-12-12", "Daily"
    )
    co2_s, co2_e, co2_def, co2_res, co2_z = _gibs_dates_meta(
        "AIRS_L3_Carbon_Dioxide_IR_Monthly", "2010-01-01", "2017-02-01", "2017-02-01", "Monthly"
    )
    ch4_s, ch4_e, ch4_def, ch4_res, ch4_z = _gibs_dates_meta(
        "AIRS_L3_Methane_400hPa_Volume_Mixing_Ratio_Monthly_Day", "2002-09-01", "2026-10-01", "2026-10-01", "Monthly"
    )
    o3_s, o3_e, o3_def, o3_res, o3_z = _gibs_dates_meta(
        "OMI_Ozone_DOAS_Total_Column", "2004-10-01", "2026-11-29", "2026-11-29", "Daily"
    )
    aod_s, aod_e, aod_def, aod_res, aod_z = _gibs_dates_meta(
        "MERRA2_Aerosol_Optical_Depth_Analysis_Monthly", "1980-01-01", "2026-10-01", "2026-10-01", "Monthly"
    )
    no2_s, no2_e, no2_def, no2_res, no2_z = _gibs_dates_meta(
        "TROPOMI_L2_Nitrogen_Dioxide_Tropospheric_Column", "2018-05-06", "2026-12-10", "2026-12-10", "Daily"
    )
    co_s, co_e, co_def, co_res, co_z = _gibs_dates_meta(
        "AIRS_L3_Carbon_Monoxide_500hPa_Volume_Mixing_Ratio_Monthly_Day", "2002-09-01", "2026-10-01", "2026-10-01", "Monthly"
    )
    sst_s, sst_e, sst_def, sst_res, sst_z = _gibs_dates_meta(
        "GHRSST_L4_MUR_Sea_Surface_Temperature", "2002-06-01", "2026-12-13", "2026-12-13", "Daily"
    )
    chl_s, chl_e, chl_def, chl_res, chl_z = _gibs_dates_meta(
        "MODIS_Aqua_L2_Chlorophyll_A", "2002-07-04", "2026-12-14", "2026-12-14", "Daily"
    )
    sw_s, sw_e, sw_def, sw_res, sw_z = _gibs_dates_meta(
        "OPERA_L3_Dynamic_Surface_Water_Extent-HLS", "2016-01-07", "2026-12-13", "2026-12-13", "Daily"
    )
    ice_s, ice_e, ice_def, ice_res, ice_z = _gibs_dates_meta(
        "GHRSST_L4_MUR_Sea_Ice_Concentration", "2002-06-01", "2026-12-13", "2026-12-13", "Daily"
    )
    snow_s, snow_e, snow_def, snow_res, snow_z = _gibs_dates_meta(
        "MODIS_Aqua_L3_Snow_Cover_Monthly_Average_Pct", "2002-07-04", "2026-11-01", "2026-11-01", "Monthly"
    )

    p_opts = _palette_options()

    layers: list[LayerMetadata] = [
        # --- CATEGORY E: GLOBAL CLIMATE (QUANTITATIVE NETCDF ENGINE) ---
        LayerMetadata(
            id="gistemp_surface_temp_anomaly",
            name="Surface Temperature Anomaly (GISTEMP v4)",
            category=LayerCategory.GLOBAL_CLIMATE,
            measurement="Near-surface air & sea-surface temperature anomaly (rel. 1951–1980)",
            units="°C",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA GISS (GHCNv4 + ERSSTv5)",
            product_version="GISTEMP v4 (1200 km smoothing)",
            observation_start=gistemp_start,
            observation_end=gistemp_end,
            default_date=gistemp_end,
            temporal_resolution="Monthly",
            spatial_resolution="2° × 2° (~220 km)",
            coverage="Global",
            status=gistemp_status,
            palette=PALETTES["diverging_thermal"]["colors"],
            available_palettes=p_opts,
            supports_palette_remap=True,
            supports_difference_map=True,
            supports_timeseries=True,
            min_value=-4.0,
            max_value=4.0,
            legend_stops=[
                LegendStop(value=-4.0, color="#144A78", label="-4.0 °C"),
                LegendStop(value=-2.0, color="#4A95C9", label="-2.0 °C"),
                LegendStop(value=0.0, color="#F5F2EB", label="0.0 °C"),
                LegendStop(value=2.0, color="#EA8B65", label="+2.0 °C"),
                LegendStop(value=4.0, color="#7A0F16", label="+4.0 °C"),
            ],
            default_opacity=0.72,
            provenance_id="gistemp_v4",
            provenance_url="https://data.giss.nasa.gov/gistemp/",
            methodology="Combines GHCNv4 land station air temperatures with NOAA ERSSTv5 ocean sea-surface temperature anomalies relative to the 1951–1980 reference period.",
            limitations="2°×2° spatial interpolation smooths fine-scale mountain/urban microclimates; high-latitude sparse periods pre-1950 have larger sampling uncertainty.",
            quality_notes="Directly parsed from NASA GISS NetCDF (`tempanomaly`); supports live colormap remapping, numerical Date B − Date A difference maps, and cosine-weighted statistics.",
            tile_url_template="/api/v1/layers/gistemp_surface_temp_anomaly/tiles/{z}/{x}/{y}",
            max_zoom=7,
        ),
        # --- CATEGORY A: VEGETATION AND LAND ---
        LayerMetadata(
            id="ndvi_modis",
            name="Vegetation Health (NDVI)",
            category=LayerCategory.VEGETATION_LAND,
            measurement="Normalized Difference Vegetation Index: (NIR − Red) / (NIR + Red)",
            units="NDVI (-0.2 to +1.0)",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA EOSDIS MODIS Terra (MOD13Q1 / GIBS)",
            product_version="Collection 6.1 (16-Day L3)",
            observation_start=ndvi_s,
            observation_end=ndvi_e,
            default_date=ndvi_def,
            temporal_resolution=ndvi_res,
            spatial_resolution="250 m (GIBS L9 tiles)",
            coverage="Global land surfaces",
            status=LayerStatus.AVAILABLE,
            palette=["#D9C5A0", "#A6C48A", "#5B9279", "#2E6F52", "#14452F"],
            legend_stops=[
                LegendStop(value=-0.1, color="#D9C5A0", label="Barren / Snow"),
                LegendStop(value=0.2, color="#A6C48A", label="Sparse Grass"),
                LegendStop(value=0.45, color="#5B9279", label="Shrub / Savanna"),
                LegendStop(value=0.70, color="#2E6F52", label="Temperate Canopy"),
                LegendStop(value=0.90, color="#14452F", label="Dense Rainforest"),
            ],
            default_opacity=0.75,
            provenance_id="modis_ndvi",
            provenance_url="https://lpdaac.usgs.gov/products/mod13q1v061/",
            methodology="Derived from surface reflectance bands as NDVI = (NIR − Red) / (NIR + Red) across 16-day cloud-screened compositing windows.",
            limitations="NDVI saturates in ultra-dense tropical canopies and indicates photosynthetic greenness, not biodiversity or carbon stock directly.",
            quality_notes="Official NASA GIBS color-mapped satellite raster; point click queries pair with live ERA5-Land reanalysis context (never disguised as satellite NDVI).",
            tile_url_template="/api/v1/layers/ndvi_modis/tiles/{z}/{x}/{y}",
            supports_timeseries=True,
            max_zoom=ndvi_z,
        ),
        LayerMetadata(
            id="evi_modis",
            name="Enhanced Vegetation Index (EVI)",
            category=LayerCategory.VEGETATION_LAND,
            measurement="Canopy-corrected vegetation productivity index",
            units="EVI (0 to 1.0)",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA EOSDIS MODIS Terra (MOD13C2 / GIBS)",
            product_version="Collection 6.1 Monthly",
            observation_start=evi_s,
            observation_end=evi_e,
            default_date=evi_def,
            temporal_resolution=evi_res,
            spatial_resolution="0.05° (~5.6 km CMG)",
            coverage="Global land",
            status=LayerStatus.AVAILABLE,
            palette=["#E2D7BD", "#B2CE8C", "#6BA368", "#35784C", "#0D472A"],
            legend_stops=[
                LegendStop(value=0.0, color="#E2D7BD", label="0.0 (Barren)"),
                LegendStop(value=0.3, color="#B2CE8C", label="0.3 (Grassland)"),
                LegendStop(value=0.6, color="#35784C", label="0.6 (Forest)"),
                LegendStop(value=0.9, color="#0D472A", label="0.9 (Dense Canopy)"),
            ],
            default_opacity=0.75,
            provenance_id="modis_evi",
            provenance_url="https://lpdaac.usgs.gov/products/mod13c2v061/",
            methodology="Uses blue band aerosol correction and canopy background adjustment factors to preserve sensitivity in high-biomass tropical forests.",
            limitations="Monthly compositing smooths short-term phenological events such as rapid agricultural green-up.",
            quality_notes="NASA GIBS L3 monthly CMG observations.",
            tile_url_template="/api/v1/layers/evi_modis/tiles/{z}/{x}/{y}",
            supports_timeseries=True,
            max_zoom=evi_z,
        ),
        LayerMetadata(
            id="land_cover_igbp",
            name="Land Use & Biome Cover (IGBP)",
            category=LayerCategory.VEGETATION_LAND,
            measurement="17-class IGBP global land cover classification",
            units="IGBP Class",
            data_type="categorical_map",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA / Boston Univ. MCD12Q1 (GIBS)",
            product_version="Collection 6.1 Annual",
            observation_start=lc_s,
            observation_end=lc_e,
            default_date=lc_def,
            temporal_resolution=lc_res,
            spatial_resolution="500 m",
            coverage="Global land",
            status=LayerStatus.AVAILABLE,
            palette=["#05450A", "#3B9A6E", "#DCD159", "#C24F44", "#B2B2B2"],
            legend_stops=[
                LegendStop(value=1, color="#05450A", label="Evergreen Forest"),
                LegendStop(value=7, color="#DCD159", label="Savanna / Shrub"),
                LegendStop(value=12, color="#E6AE4C", label="Croplands"),
                LegendStop(value=13, color="#C24F44", label="Urban Built"),
                LegendStop(value=16, color="#B2B2B2", label="Barren / Sparse"),
            ],
            default_opacity=0.68,
            provenance_id="modis_igbp",
            provenance_url="https://lpdaac.usgs.gov/products/mcd12q1v061/",
            methodology="Supervised decision-tree classification using annual MODIS spectral-temporal metrics across 17 International Geosphere-Biosphere Programme biomes.",
            limitations="Annual updates lag abrupt sub-annual clearing; mosaic landscapes can mix cropland and forest within 500 m pixels.",
            quality_notes="Official NASA GIBS categorical raster.",
            tile_url_template="/api/v1/layers/land_cover_igbp/tiles/{z}/{x}/{y}",
            max_zoom=lc_z,
        ),
        LayerMetadata(
            id="land_surface_temp",
            name="Land Surface Temperature (Daytime Skin)",
            category=LayerCategory.VEGETATION_LAND,
            measurement="Radiometric land skin temperature (NOT 2m air temperature)",
            units="°C (Kelvin converted)",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA MODIS Terra MOD11C3 (GIBS)",
            product_version="Collection 6.1 Monthly CMG",
            observation_start=lst_s,
            observation_end=lst_e,
            default_date=lst_def,
            temporal_resolution=lst_res,
            spatial_resolution="0.05° (~5.6 km)",
            coverage="Global land (clear-sky)",
            status=LayerStatus.AVAILABLE,
            palette=["#2B5B84", "#66C2A5", "#FEE08B", "#F46D43", "#9E0142"],
            legend_stops=[
                LegendStop(value=-20, color="#2B5B84", label="-20 °C"),
                LegendStop(value=0, color="#66C2A5", label="0 °C"),
                LegendStop(value=20, color="#FEE08B", label="+20 °C"),
                LegendStop(value=35, color="#F46D43", label="+35 °C"),
                LegendStop(value=50, color="#9E0142", label="+50 °C"),
            ],
            default_opacity=0.72,
            provenance_id="modis_lst",
            provenance_url="https://lpdaac.usgs.gov/products/mod11c3v061/",
            methodology="Split-window thermal infrared retrieval of surface skin emission (~10:30 local solar time overpass).",
            limitations="Measures bare soil/canopy skin temperature under clear skies, which differs systematically from shaded 2m weather-station air temperature.",
            quality_notes="Clear-sky thermal infrared bias applies over persistently cloudy tropics.",
            tile_url_template="/api/v1/layers/land_surface_temp/tiles/{z}/{x}/{y}",
            supports_timeseries=True,
            max_zoom=lst_z,
        ),
        LayerMetadata(
            id="soil_moisture_smap",
            name="Root-Zone Soil Moisture (SMAP L4)",
            category=LayerCategory.VEGETATION_LAND,
            measurement="0–100 cm root-zone volumetric water content",
            units="m³/m³",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.REANALYSED,
            source="NASA SMAP L4 (SPL4SMGP / GIBS)",
            product_version="Version 7 (Assimilated)",
            observation_start=sm_s,
            observation_end=sm_e,
            default_date=sm_def,
            temporal_resolution=sm_res,
            spatial_resolution="9 km",
            coverage="Global ice-free land",
            status=LayerStatus.AVAILABLE,
            palette=["#B35806", "#F1A340", "#F7F7F7", "#67A9CF", "#2166AC"],
            legend_stops=[
                LegendStop(value=0.05, color="#B35806", label="0.05 (Arid)"),
                LegendStop(value=0.20, color="#F1A340", label="0.20 (Dry)"),
                LegendStop(value=0.35, color="#67A9CF", label="0.35 (Moist)"),
                LegendStop(value=0.50, color="#2166AC", label="0.50 (Saturated)"),
            ],
            default_opacity=0.72,
            provenance_id="smap_l4",
            provenance_url="https://nsidc.org/data/spl4smgp",
            methodology="Assimilates SMAP L-band microwave brightness temperatures into the NASA Catchment Land Surface Model.",
            limitations="Classified as REANALYSED (microwave observation + land-surface model assimilation); dense forests attenuate L-band penetration.",
            quality_notes="Daily assimilated product starting March 2015.",
            tile_url_template="/api/v1/layers/soil_moisture_smap/tiles/{z}/{x}/{y}",
            supports_timeseries=True,
            max_zoom=sm_z,
        ),
        # --- CATEGORY B: ATMOSPHERE ---
        LayerMetadata(
            id="atmospheric_co2",
            name="Atmospheric CO₂ Column (AIRS IR & NOAA GML)",
            category=LayerCategory.ATMOSPHERE,
            measurement="Mid-tropospheric dry-air CO₂ mixing ratio & marine surface mean",
            units="ppm",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA Aqua AIRS L3 IR (GIBS) + NOAA GML Marine Surface",
            product_version="AIRS v5 IR Monthly + NOAA GML 2026",
            observation_start=co2_s,
            observation_end=co2_e,
            default_date=co2_def,
            temporal_resolution=co2_res,
            spatial_resolution="2° × 2.5° global monthly grid",
            coverage="Global (~97% fill) + global surface network",
            status=LayerStatus.AVAILABLE,
            palette=PALETTES["diverging_thermal"]["colors"],
            available_palettes=p_opts,
            supports_palette_remap=True,
            supports_timeseries=True,
            legend_stops=[
                LegendStop(value=397, color="#144A78", label="397"),
                LegendStop(value=399, color="#4A95C9", label="399"),
                LegendStop(value=401, color="#F5F2EB", label="401"),
                LegendStop(value=403, color="#EA8B65", label="403"),
                LegendStop(value=405, color="#7A0F16", label="405+ ppm"),
            ],
            default_opacity=0.82,
            provenance_id="oco2_noaa_co2",
            provenance_url="https://gml.noaa.gov/ccgg/trends/",
            methodology="Satellite mid-tropospheric thermal-IR CO₂ retrievals (AIRS L3 Monthly, decoded via official NASA GIBS v1.3 colormap for perceptual contrast) paired with NOAA GML marine-boundary-layer records (1979–2026).",
            limitations="NASA GIBS AIRS L3 IR monthly spatial tiles span 2010–2017; global concentration trend charts extend continuously to 2026 from NOAA GML marine stations & Mauna Loa.",
            quality_notes="Concentration (ppm) reflects cumulative atmospheric retention, not annual emission rates (GtCO₂/yr).",
            tile_url_template="/api/v1/layers/atmospheric_co2/tiles/{z}/{x}/{y}",
            max_zoom=co2_z,
        ),
        LayerMetadata(
            id="atmospheric_methane",
            name="Atmospheric Methane (AIRS 400 hPa & NOAA GML)",
            category=LayerCategory.ATMOSPHERE,
            measurement="Mid-tropospheric CH₄ mixing ratio & surface marine global mean",
            units="ppb",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA Aqua AIRS (GIBS) + NOAA GML",
            product_version="AIRS v7 Monthly / NOAA GML CH₄",
            observation_start=ch4_s,
            observation_end=ch4_e,
            default_date=ch4_def,
            temporal_resolution=ch4_res,
            spatial_resolution="1° × 1° (~110 km)",
            coverage="Global",
            status=LayerStatus.AVAILABLE,
            palette=PALETTES["gas_spectrum"]["colors"],
            available_palettes=p_opts,
            supports_palette_remap=True,
            supports_timeseries=True,
            legend_stops=[
                LegendStop(value=1800, color="#154B7E", label="1800"),
                LegendStop(value=1845, color="#4899CA", label="1845"),
                LegendStop(value=1885, color="#E7F1F3", label="1885"),
                LegendStop(value=1925, color="#F1B06C", label="1925"),
                LegendStop(value=1980, color="#821218", label="1980+ ppb"),
            ],
            default_opacity=0.80,
            provenance_id="airs_noaa_ch4",
            provenance_url="https://gml.noaa.gov/ccgg/trends_ch4/",
            methodology="Thermal infrared retrieval at ~400 hPa mid-troposphere (AIRS, dynamically contrast-stretched across active 1800–1980 ppb planetary range using official GIBS LUT) coupled with NOAA GML global surface network (1983–present).",
            limitations="Mid-tropospheric thermal IR sensitivity peaks at 300–500 hPa rather than surface point plumes.",
            quality_notes="Monthly daytime L3 spatial grid + global surface trend record.",
            tile_url_template="/api/v1/layers/atmospheric_methane/tiles/{z}/{x}/{y}",
            max_zoom=ch4_z,
        ),
        LayerMetadata(
            id="aerosol_optical_depth",
            name="Aerosol Optical Depth (MERRA-2)",
            category=LayerCategory.ATMOSPHERE,
            measurement="Total aerosol extinction optical thickness at 550 nm",
            units="AOD (dimensionless)",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.REANALYSED,
            source="NASA GMAO MERRA-2 (GIBS)",
            product_version="M2TMNXAER v5.12.4",
            observation_start=aod_s,
            observation_end=aod_e,
            default_date=aod_def,
            temporal_resolution=aod_res,
            spatial_resolution="0.5° × 0.625°",
            coverage="Global",
            status=LayerStatus.AVAILABLE,
            palette=PALETTES["aerosol_plume"]["colors"],
            available_palettes=p_opts,
            supports_palette_remap=True,
            legend_stops=[
                LegendStop(value=0.02, color="#1C5E8C", label="0.02 Clean"),
                LegendStop(value=0.10, color="#6EBAD9", label="0.10"),
                LegendStop(value=0.25, color="#F2EFE4", label="0.25 Haze"),
                LegendStop(value=0.45, color="#F2A154", label="0.45"),
                LegendStop(value=0.70, color="#7E1018", label="0.70+ Peak"),
            ],
            default_opacity=0.82,
            provenance_id="merra2_aod",
            provenance_url="https://gmao.gsfc.nasa.gov/reanalysis/MERRA-2/",
            methodology="Assimilates MODIS, MISR, and AERONET aerosol optical depth into GEOS-5 (1980–present), power-law stretched across active plume intensities from official NASA GIBS colormap LUT.",
            limitations="Reanalysis assimilation bridges sensor gaps and pre-MODIS years (1980–1999) via model transport + AVHRR constraints.",
            quality_notes="Captures Saharan dust plumes, wildfire smoke, and industrial sulfate aerosol burdens.",
            tile_url_template="/api/v1/layers/aerosol_optical_depth/tiles/{z}/{x}/{y}",
            max_zoom=aod_z,
        ),
        LayerMetadata(
            id="atmospheric_ozone",
            name="Total Column Ozone (OMI DOAS)",
            category=LayerCategory.ATMOSPHERE,
            measurement="Total atmospheric ozone column burden",
            units="Dobson Units (DU)",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA Aura OMI (OMDOAO3e / GIBS)",
            product_version="Collection 3 Daily",
            observation_start=o3_s,
            observation_end=o3_e,
            default_date=o3_def,
            temporal_resolution=o3_res,
            spatial_resolution="0.25° × 0.25°",
            coverage="Global sunlit Earth",
            status=LayerStatus.AVAILABLE,
            palette=PALETTES["ozone_uv"]["colors"],
            available_palettes=p_opts,
            supports_palette_remap=True,
            legend_stops=[
                LegendStop(value=175, color="#1B3B7A", label="175 Hole"),
                LegendStop(value=240, color="#4A89C8", label="240"),
                LegendStop(value=300, color="#E9F2F6", label="300 DU"),
                LegendStop(value=370, color="#EDA167", label="370"),
                LegendStop(value=450, color="#7A1016", label="450+ DU"),
            ],
            default_opacity=0.78,
            provenance_id="omi_ozone",
            provenance_url="https://disc.gsfc.nasa.gov/datasets/OMDOAO3e_003/summary",
            methodology="Differential Optical Absorption Spectroscopy (DOAS) UV backscatter retrieval from Aura OMI, mapped from official NASA GIBS colormap onto high-contrast UV spectral scale.",
            limitations="Polar night regions lack UV sunlight during winter months.",
            quality_notes="Tracks seasonal stratospheric ozone hole dynamics.",
            tile_url_template="/api/v1/layers/atmospheric_ozone/tiles/{z}/{x}/{y}",
            max_zoom=o3_z,
        ),
        LayerMetadata(
            id="tropospheric_no2",
            name="Tropospheric Nitrogen Dioxide (Sentinel-5P TROPOMI)",
            category=LayerCategory.ATMOSPHERE,
            measurement="Tropospheric NO₂ vertical column density (urban/industrial emissions proxy)",
            units="10¹⁵ molec/cm²",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="Copernicus Sentinel-5P TROPOMI (NASA GIBS)",
            product_version="L2 OFFL/NRTI Daily",
            observation_start=no2_s,
            observation_end=no2_e,
            default_date=no2_def,
            temporal_resolution=no2_res,
            spatial_resolution="5.5 × 3.5 km",
            coverage="Global sunlit Earth",
            status=LayerStatus.AVAILABLE,
            palette=PALETTES["aerosol_plume"]["colors"],
            available_palettes=p_opts,
            supports_palette_remap=True,
            legend_stops=[
                LegendStop(value=0.3, color="#1C5E8C", label="0.3"),
                LegendStop(value=1.5, color="#6EBAD9", label="1.5"),
                LegendStop(value=3.5, color="#F2EFE4", label="3.5"),
                LegendStop(value=7.0, color="#F2A154", label="7.0"),
                LegendStop(value=11.0, color="#7E1018", label="11+ Peak"),
            ],
            default_opacity=0.86,
            provenance_id="tropomi_no2",
            provenance_url="https://dataspace.copernicus.eu/explore-data/data-collections/sentinel-data/sentinel-5p",
            methodology="Sentinel-5P UV-VIS spectrometer retrieval of tropospheric NO₂ columns, power-stretched across urban & shipping corridor plumes from official GIBS colormap LUT.",
            limitations="Cloud-covered pixels and polar night swaths contain gaps.",
            quality_notes="Highlights fossil-fuel combustion, megacity highways, and shipping lanes.",
            tile_url_template="/api/v1/layers/tropospheric_no2/tiles/{z}/{x}/{y}",
            max_zoom=no2_z,
        ),
        LayerMetadata(
            id="atmospheric_co",
            name="Carbon Monoxide & Biomass Plumes (AIRS CO)",
            category=LayerCategory.ATMOSPHERE,
            measurement="Mid-tropospheric carbon monoxide mixing ratio (500 hPa)",
            units="ppb",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA Aqua AIRS L3 (GIBS)",
            product_version="AIRS v7 Monthly",
            observation_start=co_s,
            observation_end=co_e,
            default_date=co_def,
            temporal_resolution=co_res,
            spatial_resolution="1° × 1°",
            coverage="Global",
            status=LayerStatus.AVAILABLE,
            palette=PALETTES["inferno_warm"]["colors"],
            available_palettes=p_opts,
            supports_palette_remap=True,
            legend_stops=[
                LegendStop(value=55, color="#123E6C", label="55 ppb"),
                LegendStop(value=80, color="#489ACD", label="80"),
                LegendStop(value=105, color="#F7F3EB", label="105"),
                LegendStop(value=130, color="#EE9466", label="130"),
                LegendStop(value=155, color="#7D1016", label="155+ ppb"),
            ],
            default_opacity=0.82,
            provenance_id="airs_co",
            provenance_url="https://airs.jpl.nasa.gov/",
            methodology="Thermal infrared retrieval at 500 hPa tracing incomplete combustion from wildfires, savanna burning, and industrial corridors.",
            limitations="Tracks mid-tropospheric transport plumes across basins rather than ground-level street pollution.",
            quality_notes="100% global monthly fill decoded via NASA GIBS LUT.",
            tile_url_template="/api/v1/layers/atmospheric_co/tiles/{z}/{x}/{y}",
            max_zoom=co_z,
        ),
        LayerMetadata(
            id="nitrous_oxide_gml",
            name="Atmospheric Nitrous Oxide (NOAA GML)",
            category=LayerCategory.ATMOSPHERE,
            measurement="Global marine surface N₂O dry-air mole fraction",
            units="ppb",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NOAA Global Monitoring Laboratory",
            product_version="GML CCGG 2026",
            observation_start="2001-01-01",
            observation_end="2026-08-01",
            default_date="2026-08-01",
            temporal_resolution="Monthly",
            spatial_resolution="Global marine boundary layer network",
            coverage="Global surface time series (no gridded GIBS raster)",
            status=LayerStatus.AVAILABLE,
            palette=["#2E6F52", "#D49A2A", "#D95D39"],
            legend_stops=[
                LegendStop(value=316, color="#2E6F52", label="316 ppb (2001)"),
                LegendStop(value=328, color="#D49A2A", label="328 ppb (2015)"),
                LegendStop(value=340, color="#D95D39", label="340 ppb (2026)"),
            ],
            default_opacity=0.65,
            provenance_id="noaa_n2o",
            provenance_url="https://gml.noaa.gov/ccgg/trends_n2o/",
            methodology="Gas-chromatography & optical measurements across NOAA GML global cooperative air sampling sites (2001–present).",
            limitations="Well-mixed long-lived trace gas (~109 yr lifetime); provides authoritative global time series without high-res spatial tile overlay.",
            quality_notes="Authoritative flask & in-situ record with monthly uncertainty bounds.",
            tile_url_template=None,
            supports_timeseries=True,
            max_zoom=5,
        ),
        # --- CATEGORY C: OCEANS AND WATER ---
        LayerMetadata(
            id="gpcp_precipitation",
            name="Global Precipitation (GPCP v2.3)",
            category=LayerCategory.OCEANS_WATER,
            measurement="Merged satellite–rain-gauge monthly mean precipitation rate",
            units="mm/day",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NOAA PSL / NASA GPCP v2.3",
            product_version="Version 2.3 Monthly NetCDF",
            observation_start=gpcp_start,
            observation_end=gpcp_end,
            default_date=gpcp_end,
            temporal_resolution="Monthly",
            spatial_resolution="2.5° × 2.5°",
            coverage="Global land & ocean",
            status=gpcp_status,
            palette=PALETTES["hydro_blues"]["colors"],
            available_palettes=p_opts,
            supports_palette_remap=True,
            supports_difference_map=True,
            supports_timeseries=True,
            min_value=0.0,
            max_value=14.0,
            legend_stops=[
                LegendStop(value=0.5, color="#EDE2CC", label="0.5 mm/d"),
                LegendStop(value=4.0, color="#4199BF", label="4.0 mm/d"),
                LegendStop(value=8.0, color="#1B609A", label="8.0 mm/d"),
                LegendStop(value=14.0, color="#0C3166", label="14+ mm/d"),
            ],
            default_opacity=0.72,
            provenance_id="gpcp_v23",
            provenance_url="https://psl.noaa.gov/data/gridded/data.gpcp.html",
            methodology="Merges passive microwave & infrared satellite precipitation estimates with global GPCC rain-gauge observations.",
            limitations="2.5° grid resolves synoptic monsoons and ITCZ bands rather than local convective storms.",
            quality_notes="Directly parsed from NOAA NetCDF (`precip`); supports palette remapping, numerical Date B − Date A difference tiles, and regional statistics.",
            tile_url_template="/api/v1/layers/gpcp_precipitation/tiles/{z}/{x}/{y}",
            max_zoom=7,
        ),
        LayerMetadata(
            id="ocean_sst_mur",
            name="Ocean Surface Temperature (GHRSST MUR)",
            category=LayerCategory.OCEANS_WATER,
            measurement="Foundation Sea Surface Temperature (SST)",
            units="°C",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA JPL PO.DAAC GHRSST MUR L4 (GIBS)",
            product_version="MUR v4.1 Daily 1 km",
            observation_start=sst_s,
            observation_end=sst_e,
            default_date=sst_def,
            temporal_resolution=sst_res,
            spatial_resolution="1 km (0.01°)",
            coverage="Global ice-free ocean",
            status=LayerStatus.AVAILABLE,
            palette=["#1E3C72", "#2A9D8F", "#E9C46A", "#E76F51", "#9E2A2B"],
            legend_stops=[
                LegendStop(value=-1.8, color="#1E3C72", label="-1.8 °C (Polar)"),
                LegendStop(value=10.0, color="#2A9D8F", label="10 °C"),
                LegendStop(value=22.0, color="#E9C46A", label="22 °C"),
                LegendStop(value=31.0, color="#9E2A2B", label="31 °C (Warm Pool)"),
            ],
            default_opacity=0.74,
            provenance_id="ghrsst_mur",
            provenance_url="https://podaac.jpl.nasa.gov/dataset/MUR-JPL-L4-GLOB-v4.1",
            methodology="Multi-scale Ultrahigh Resolution variational blending of MODIS, AVHRR, AMSR2, and in-situ drifting buoys.",
            limitations="Foundation SST removes diurnal skin warming spikes; coastal pixels within ~2 km can have land-contamination noise.",
            quality_notes="Daily 1 km L4 ocean thermal analysis.",
            tile_url_template="/api/v1/layers/ocean_sst_mur/tiles/{z}/{x}/{y}",
            max_zoom=sst_z,
        ),
        LayerMetadata(
            id="ocean_chlorophyll",
            name="Ocean Phytoplankton Chlorophyll-a",
            category=LayerCategory.OCEANS_WATER,
            measurement="Near-surface chlorophyll-a pigment concentration",
            units="mg/m³",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA OceanColor MODIS Aqua (GIBS)",
            product_version="R2022.0 L2 Daily",
            observation_start=chl_s,
            observation_end=chl_e,
            default_date=chl_def,
            temporal_resolution=chl_res,
            spatial_resolution="1 km",
            coverage="Global sunlit cloud-free oceans",
            status=LayerStatus.AVAILABLE,
            palette=["#081D58", "#225EA8", "#41B6C4", "#A1DAB4", "#D95F0E"],
            legend_stops=[
                LegendStop(value=0.03, color="#081D58", label="0.03 (Oligotrophic)"),
                LegendStop(value=0.30, color="#225EA8", label="0.30 mg/m³"),
                LegendStop(value=3.0, color="#41B6C4", label="3.0 mg/m³"),
                LegendStop(value=20.0, color="#D95F0E", label="20+ (Bloom)"),
            ],
            default_opacity=0.78,
            provenance_id="modis_chlorophyll",
            provenance_url="https://oceancolor.gsfc.nasa.gov/",
            methodology="Blue-to-green ocean reflectance band ratio calibrated for marine phytoplankton chlorophyll-a.",
            limitations="Daily swath tracks show orbital gaps and cloud masking; CDOM/sediment in river deltas can bias coastal retrievals high.",
            quality_notes="Proxy for phytoplankton biomass & marine primary productivity.",
            tile_url_template="/api/v1/layers/ocean_chlorophyll/tiles/{z}/{x}/{y}",
            max_zoom=chl_z,
        ),
        LayerMetadata(
            id="surface_water_extent",
            name="Dynamic Surface Water Extent (OPERA HLS)",
            category=LayerCategory.OCEANS_WATER,
            measurement="Inland & coastal open surface water mask",
            units="Water Class",
            data_type="binary_mask",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA JPL OPERA DSWx-HLS (GIBS)",
            product_version="Version 1.0 (Landsat + Sentinel-2)",
            observation_start=sw_s,
            observation_end=sw_e,
            default_date=sw_def,
            temporal_resolution=sw_res,
            spatial_resolution="30 m",
            coverage="Global land surfaces",
            status=LayerStatus.AVAILABLE,
            palette=["#012A4A", "#0077B6", "#90E0EF"],
            legend_stops=[
                LegendStop(value=1, color="#0077B6", label="Open Water"),
                LegendStop(value=2, color="#90E0EF", label="Partial / Wetland"),
            ],
            default_opacity=0.80,
            provenance_id="opera_dswx",
            provenance_url="https://www.jpl.nasa.gov/go/opera",
            methodology="Harmonized Landsat-8/9 and Sentinel-2 30m water classification mask; maps surface water area (distinct from total aquifer freshwater storage).",
            limitations="High-resolution tiles reflect recent satellite overpass windows and surface area only, not subsurface groundwater volume.",
            quality_notes="30 m dynamic flood, lake, and river surface mask.",
            tile_url_template="/api/v1/layers/surface_water_extent/tiles/{z}/{x}/{y}",
            max_zoom=sw_z,
        ),
        # --- CATEGORY D: ICE AND CRYOSPHERE ---
        LayerMetadata(
            id="arctic_sea_ice",
            name="Polar Sea Ice Concentration & Extent",
            category=LayerCategory.CRYOSPHERE,
            measurement="Sea ice fractional concentration (GIBS) + NSIDC v4.0 hemisphere extent",
            units="% concentration / 10⁶ km²",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA GHRSST MUR Sea Ice + NOAA/NSIDC Sea Ice Index v4.0",
            product_version="MUR L4 / NSIDC G02135 v4.0",
            observation_start=ice_s,
            observation_end=ice_e,
            default_date=ice_def,
            temporal_resolution=ice_res,
            spatial_resolution="1–25 km",
            coverage="Global polar oceans (Arctic & Antarctic)",
            status=LayerStatus.AVAILABLE,
            palette=["#0B293C", "#1B5E7A", "#4BA3C7", "#AEE1F9", "#F4FBFF"],
            legend_stops=[
                LegendStop(value=15, color="#1B5E7A", label="15% (Ice Edge)"),
                LegendStop(value=50, color="#4BA3C7", label="50%"),
                LegendStop(value=85, color="#AEE1F9", label="85%"),
                LegendStop(value=100, color="#F4FBFF", label="100% Pack Ice"),
            ],
            default_opacity=0.60,
            provenance_id="nsidc_sea_ice",
            provenance_url="https://nsidc.org/data/g02135",
            methodology="Passive microwave sea ice concentration gridded daily, paired with NOAA/NSIDC v4.0 Arctic & Antarctic sea ice extent records (1978–present).",
            limitations="Sea ice extent/concentration measures 2D surface coverage (km²), distinct from total sea ice thickness or volume (km³).",
            quality_notes="Default opacity 60% as configured; date comparisons report real NSIDC km² extent & % change.",
            tile_url_template="/api/v1/layers/arctic_sea_ice/tiles/{z}/{x}/{y}",
            supports_timeseries=True,
            max_zoom=ice_z,
        ),
        LayerMetadata(
            id="snow_cover_modis",
            name="Continental Snow Cover (%)",
            category=LayerCategory.CRYOSPHERE,
            measurement="Monthly fractional snow-covered land surface",
            units="%",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA MODIS Aqua MYD10CM (GIBS)",
            product_version="Collection 6.1 Monthly",
            observation_start=snow_s,
            observation_end=snow_e,
            default_date=snow_def,
            temporal_resolution=snow_res,
            spatial_resolution="0.05° (~5.6 km)",
            coverage="Global land",
            status=LayerStatus.AVAILABLE,
            palette=["#1E4C6B", "#5299B8", "#9DD1E6", "#EBF7FC"],
            legend_stops=[
                LegendStop(value=10, color="#1E4C6B", label="10%"),
                LegendStop(value=50, color="#5299B8", label="50%"),
                LegendStop(value=100, color="#EBF7FC", label="100% Snow"),
            ],
            default_opacity=0.65,
            provenance_id="modis_snow",
            provenance_url="https://nsidc.org/data/myd10cm",
            methodology="Normalized Difference Snow Index (NDSI) monthly clear-sky land composite.",
            limitations="High-latitude polar winter darkness interrupts optical NDSI observations above ~70° latitude.",
            quality_notes="Tracks seasonal Northern Hemisphere spring snow retreat.",
            tile_url_template="/api/v1/layers/snow_cover_modis/tiles/{z}/{x}/{y}",
            supports_timeseries=True,
            max_zoom=snow_z,
        ),
        # --- AUTHENTICATED INTEGRATION-READY INDICATORS (NEVER FAKED WHEN KEYS ABSENT) ---
        LayerMetadata(
            id="hansen_forest_loss_gee",
            name="Annual Forest Loss & Gain (Hansen GFC via GEE)",
            category=LayerCategory.VEGETATION_LAND,
            measurement="30 m tree-cover loss & gain events",
            units="Year of Loss / Binary Gain",
            data_type="categorical_map",
            epistemic_type=EpistemicType.OBSERVED,
            source="UMD / Google Earth Engine (UMD/hansen/global_forest_change_2023_v1_11)",
            product_version="v1.11 (2000–2023)",
            observation_start="2001-01-01",
            observation_end="2023-12-31",
            default_date="2023-01-01",
            temporal_resolution="Annual",
            spatial_resolution="30 m",
            coverage="Global land (except Antarctica)",
            status=LayerStatus.AVAILABLE if gee_available else LayerStatus.INTEGRATION_REQUIRED,
            palette=["#2E6F52", "#E76F51", "#9B2226"],
            default_opacity=0.75,
            provenance_id="hansen_gfc_gee",
            provenance_url="https://developers.google.com/earth-engine/datasets/catalog/UMD_hansen_global_forest_change_2023_v1_11",
            methodology="Landsat 30m multi-temporal spectral classification of stand-replacing tree cover disturbance.",
            limitations="Tree cover loss includes both natural wildfire/harvest forestry rotations and permanent deforestation.",
            quality_notes="Requires authenticated Google Earth Engine credentials on the backend.",
            integration_requirement=None if gee_available else gee_status["message"],
            tile_url_template="/api/v1/layers/hansen_forest_loss_gee/tiles/{z}/{x}/{y}" if gee_available else None,
            max_zoom=12,
        ),
        LayerMetadata(
            id="era5_soil_water_cds",
            name="ERA5-Land Deep Soil & Runoff Reanalysis (CDS)",
            category=LayerCategory.OCEANS_WATER,
            measurement="Hourly/Monthly 9 km volumetric soil water & total runoff",
            units="m³/m³ / mm",
            data_type="continuous_raster",
            epistemic_type=EpistemicType.REANALYSED,
            source="Copernicus Climate Data Store (ECMWF ERA5-Land)",
            product_version="ERA5-Land Monthly",
            observation_start="1950-01-01",
            observation_end="2026-11-01",
            default_date="2026-10-01",
            temporal_resolution="Monthly",
            spatial_resolution="0.1° (~9 km)",
            coverage="Global land",
            status=LayerStatus.AVAILABLE if cds_available else LayerStatus.INTEGRATION_REQUIRED,
            palette=PALETTES["hydro_blues"]["colors"],
            default_opacity=0.70,
            provenance_id="era5_cds",
            provenance_url="https://cds.climate.copernicus.eu/datasets/reanalysis-era5-land-monthly-means",
            methodology="ECMWF H-TESSEL land-surface model forced by ERA5 atmospheric reanalysis.",
            limitations="Full global NetCDF batch retrieval requires CDS API credentials; point coordinate ERA5-Land queries remain live via Open-Meteo.",
            quality_notes="Configure CDSAPI_KEY in .env to enable bulk CDS dataset downloads.",
            integration_requirement=None if cds_available else cds_status["message"],
            tile_url_template=None,
            max_zoom=8,
        ),
    ]
    return layers


@lru_cache(maxsize=1)
def _layer_index() -> dict[str, LayerMetadata]:
    return {layer.id: layer for layer in get_layer_catalog()}


def get_layer_by_id(layer_id: str) -> LayerMetadata | None:
    return _layer_index().get(layer_id)


# Map our internal layer IDs -> NASA GIBS WMTS identifiers
GIBS_LAYER_MAP: dict[str, str] = {
    "ndvi_modis": "MODIS_Terra_L3_NDVI_16Day",
    "evi_modis": "MODIS_Terra_L3_EVI_Monthly",
    "land_cover_igbp": "MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual",
    "land_surface_temp": "MODIS_Terra_L3_Land_Surface_Temp_Monthly_CMG_Day_TES",
    "soil_moisture_smap": "SMAP_L4_Analyzed_Root_Zone_Soil_Moisture",
    "atmospheric_co2": "AIRS_L3_Carbon_Dioxide_IR_Monthly",
    "atmospheric_methane": "AIRS_L3_Methane_400hPa_Volume_Mixing_Ratio_Monthly_Day",
    "aerosol_optical_depth": "MERRA2_Aerosol_Optical_Depth_Analysis_Monthly",
    "atmospheric_ozone": "OMI_Ozone_DOAS_Total_Column",
    "tropospheric_no2": "TROPOMI_L2_Nitrogen_Dioxide_Tropospheric_Column",
    "atmospheric_co": "AIRS_L3_Carbon_Monoxide_500hPa_Volume_Mixing_Ratio_Monthly_Day",
    "ocean_sst_mur": "GHRSST_L4_MUR_Sea_Surface_Temperature",
    "ocean_chlorophyll": "MODIS_Aqua_L2_Chlorophyll_A",
    "surface_water_extent": "OPERA_L3_Dynamic_Surface_Water_Extent-HLS",
    "arctic_sea_ice": "GHRSST_L4_MUR_Sea_Ice_Concentration",
    "snow_cover_modis": "MODIS_Aqua_L3_Snow_Cover_Monthly_Average_Pct",
}


@lru_cache(maxsize=32)
def get_layer_available_dates(layer_id: str) -> tuple[list[str], int | None]:
    if layer_id in ("gistemp_surface_temp_anomaly", "gpcp_precipitation"):
        try:
            dates = get_netcdf_available_dates(layer_id)
            return dates, 30
        except Exception:
            return [], 30

    if layer_id == "nitrous_oxide_gml":
        return [f"{yr}-{m:02d}-01" for yr in range(2001, 2027) for m in range(1, 13) if not (yr == 2026 and m > 8)], 30

    gibs_id = GIBS_LAYER_MAP.get(layer_id)
    if gibs_id:
        specs = load_gibs_capabilities()
        spec = specs.get(gibs_id)
        if spec:
            return enumerate_gibs_dates(spec, limit=300), spec.cadence_days
    return [], None


def get_provenance_record(dataset_id: str) -> ProvenanceRecord | None:
    for layer in get_layer_catalog():
        if layer.provenance_id == dataset_id or layer.id == dataset_id:
            return ProvenanceRecord(
                id=layer.provenance_id,
                title=layer.name,
                provider=layer.source,
                product_version=layer.product_version,
                epistemic_type=layer.epistemic_type,
                units=layer.units,
                spatial_resolution=layer.spatial_resolution,
                temporal_resolution=layer.temporal_resolution,
                geographic_coverage=layer.coverage,
                methodology=layer.methodology,
                quality_flags=layer.quality_notes,
                limitations=layer.limitations,
                citation=f"{layer.source}. ({layer.product_version}). {layer.name}. Retrieved from {layer.provenance_url}",
                url=layer.provenance_url,
            )
    return None
