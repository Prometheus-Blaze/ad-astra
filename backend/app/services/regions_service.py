from __future__ import annotations

from app.schemas import RegionSummary


REGIONS: list[RegionSummary] = [
    RegionSummary(
        id="global",
        name="Global Planet",
        biome="Planetary Biosphere & Cryosphere",
        center_lat=15.0,
        center_lon=10.0,
        bbox=[-180.0, -85.0, 180.0, 85.0],
        area_km2=510_072_000.0,
        description="Full planetary overview combining global surface temperature anomalies, ocean currents, atmospheric composition, and polar ice.",
        featured_layers=["gistemp_surface_temp_anomaly", "ndvi_modis", "arctic_sea_ice"],
        geojson={
            "type": "Feature",
            "properties": {"id": "global", "name": "Global Planet"},
            "geometry": {
                "type": "Polygon",
                "coordinates": [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]]],
            },
        },
    ),
    RegionSummary(
        id="amazon_basin",
        name="Amazon Rainforest Basin",
        biome="Tropical Moist Broadleaf Forest",
        center_lat=-4.2,
        center_lon=-62.5,
        bbox=[-78.0, -16.0, -49.0, 5.0],
        area_km2=6_112_000.0,
        description="Earth's largest tropical rainforest carbon sink and hydrological engine, sensitive to drought stress, fire, and land-use transitions.",
        featured_layers=["ndvi_modis", "evi_modis", "gpcp_precipitation", "soil_moisture_smap"],
        geojson={
            "type": "Feature",
            "properties": {"id": "amazon_basin", "name": "Amazon Rainforest Basin"},
            "geometry": {
                "type": "Polygon",
                "coordinates": [[[-78, -16], [-49, -16], [-49, 5], [-78, 5], [-78, -16]]],
            },
        },
    ),
    RegionSummary(
        id="arctic_ocean",
        name="Arctic Ocean & Beaufort Gyre",
        biome="Polar Marine Cryosphere",
        center_lat=76.5,
        center_lon=-145.0,
        bbox=[-180.0, 66.5, 180.0, 89.5],
        area_km2=14_056_000.0,
        description="Rapidly warming polar basin experiencing ~2.5–3.5× global mean warming amplification and dramatic summer sea-ice retreat.",
        featured_layers=["arctic_sea_ice", "gistemp_surface_temp_anomaly", "snow_cover_modis"],
        geojson={
            "type": "Feature",
            "properties": {"id": "arctic_ocean", "name": "Arctic Ocean & Beaufort Gyre"},
            "geometry": {
                "type": "Polygon",
                "coordinates": [[[-180, 66.5], [180, 66.5], [180, 89.5], [-180, 89.5], [-180, 66.5]]],
            },
        },
    ),
    RegionSummary(
        id="greenland_ice",
        name="Greenland Ice Sheet",
        biome="Continental Ice Sheet",
        center_lat=72.0,
        center_lon=-42.0,
        bbox=[-58.0, 60.0, -20.0, 83.0],
        area_km2=1_710_000.0,
        description="Second largest ice mass on Earth, holding ~7.4 m of global sea-level equivalent.",
        featured_layers=["snow_cover_modis", "gistemp_surface_temp_anomaly", "land_surface_temp"],
        geojson={
            "type": "Feature",
            "properties": {"id": "greenland_ice", "name": "Greenland Ice Sheet"},
            "geometry": {
                "type": "Polygon",
                "coordinates": [[[-58, 60], [-20, 60], [-20, 83], [-58, 83], [-58, 60]]],
            },
        },
    ),
    RegionSummary(
        id="sahel_corridor",
        name="Sahel–Sahara Transition Zone",
        biome="Semi-Arid Savanna & Desert Margin",
        center_lat=14.5,
        center_lon=8.0,
        bbox=[-17.0, 10.0, 35.0, 20.0],
        area_km2=3_053_000.0,
        description="Climate-sensitive rainfall gradient between the Sahara Desert and Sudanian savanna, shaped by monsoon shifts and dust aerosols.",
        featured_layers=["gpcp_precipitation", "aerosol_optical_depth", "ndvi_modis", "soil_moisture_smap"],
        geojson={
            "type": "Feature",
            "properties": {"id": "sahel_corridor", "name": "Sahel–Sahara Transition Zone"},
            "geometry": {
                "type": "Polygon",
                "coordinates": [[[-17, 10], [35, 10], [35, 20], [-17, 20], [-17, 10]]],
            },
        },
    ),
    RegionSummary(
        id="himalaya_tibet",
        name="Himalaya & Tibetan Plateau",
        biome="High-Altitude Third Pole Cryosphere",
        center_lat=32.5,
        center_lon=86.5,
        bbox=[73.0, 26.0, 102.0, 39.0],
        area_km2=2_500_000.0,
        description="Asia's Water Tower storing alpine glaciers and seasonal snowpack feeding major Asian river basins.",
        featured_layers=["snow_cover_modis", "land_surface_temp", "gpcp_precipitation"],
        geojson={
            "type": "Feature",
            "properties": {"id": "himalaya_tibet", "name": "Himalaya & Tibetan Plateau"},
            "geometry": {
                "type": "Polygon",
                "coordinates": [[[73, 26], [102, 26], [102, 39], [73, 39], [73, 26]]],
            },
        },
    ),
    RegionSummary(
        id="coral_triangle",
        name="Coral Triangle & Indo-Pacific Warm Pool",
        biome="Tropical Marine Biodiversity Hotspot",
        center_lat=-3.5,
        center_lon=128.0,
        bbox=[105.0, -15.0, 155.0, 10.0],
        area_km2=5_700_000.0,
        description="Epicenter of marine biodiversity and ocean thermal heat storage, vulnerable to marine heatwaves and coral bleaching.",
        featured_layers=["ocean_sst_mur", "ocean_chlorophyll", "gpcp_precipitation"],
        geojson={
            "type": "Feature",
            "properties": {"id": "coral_triangle", "name": "Coral Triangle & Warm Pool"},
            "geometry": {
                "type": "Polygon",
                "coordinates": [[[105, -15], [155, -15], [155, 10], [105, 10], [105, -15]]],
            },
        },
    ),
    RegionSummary(
        id="congo_basin",
        name="Congo Basin Rainforest",
        biome="Equatorial Tropical Forest & Peatlands",
        center_lat=0.5,
        center_lon=21.5,
        bbox=[11.0, -6.0, 30.0, 5.0],
        area_km2=3_700_000.0,
        description="World's second-largest tropical rainforest and Cuvette Centrale peatland carbon reservoir.",
        featured_layers=["ndvi_modis", "evi_modis", "gpcp_precipitation"],
        geojson={
            "type": "Feature",
            "properties": {"id": "congo_basin", "name": "Congo Basin Rainforest"},
            "geometry": {
                "type": "Polygon",
                "coordinates": [[[11, -6], [30, -6], [30, 5], [11, 5], [11, -6]]],
            },
        },
    ),
]


def list_regions() -> list[RegionSummary]:
    return REGIONS


def get_region_by_id(region_id: str) -> RegionSummary | None:
    for r in REGIONS:
        if r.id == region_id:
            return r
    return None
