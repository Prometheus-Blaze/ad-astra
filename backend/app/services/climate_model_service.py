from __future__ import annotations

import json
import logging
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from fair import FAIR
from fair.interface import fill, initialise
from fair.io import read_properties

from app.config import BASE_DIR, get_settings
from app.schemas import ScenarioCreateRequest
from app.services.data_bootstrap import ensure_dataset_file

logger = logging.getLogger(__name__)
APP_DATA_DIR = Path(__file__).resolve().parent.parent / "data"


BASELINE_PATHWAY_META: dict[str, dict[str, str]] = {
    "ssp119": {
        "label": "SSP1-1.9 (Sustainability / 1.5°C-aligned)",
        "description": "Rapid global decarbonization reaching net-zero CO₂ around mid-century.",
    },
    "ssp126": {
        "label": "SSP1-2.6 (Low Emissions / Below 2°C)",
        "description": "Strong sustainable development & clean-energy transition pathway.",
    },
    "ssp245": {
        "label": "SSP2-4.5 (Middle of the Road — Default Reference)",
        "description": "Historical socioeconomic trends continue without major climate policy breakthroughs.",
    },
    "ssp370": {
        "label": "SSP3-7.0 (Regional Rivalry / High Emissions)",
        "description": "High fossil reliance, slow technological cooperation, and elevated land-use pressure.",
    },
    "ssp585": {
        "label": "SSP5-8.5 (Fossil-Fueled Development)",
        "description": "Rapid economic growth powered by unmitigated fossil fuel expansion.",
    },
}


# Documented Biophysical Forest Restoration CDR Parameters
# Grounded in Griscom et al. (2017 PNAS), Roe et al. (2021 Nature Climate Change), IPCC AR6 WGIII Ch.7
RESTORATION_PARAMS = {
    "max_biophysical_area_mha": 678.0,
    "peak_annual_uptake_gtco2_yr": 4.8,
    "maturation_midpoint_years": 18.0,
    "maturation_steepness": 0.20,
    "saturation_pool_gtco2": 210.0,
    "permanence_discount_factor": 0.85,
    "reference": "Griscom et al. (2017) PNAS; Roe et al. (2021) Nature Climate Change; IPCC AR6 WGIII AFOLU",
}


@lru_cache(maxsize=1)
def _load_calibrated_ensemble_files() -> tuple[pd.DataFrame, str, str]:
    bundled_params = APP_DATA_DIR / "calibrated_constrained_parameters_calibration1.4.1.csv"
    bundled_species = APP_DATA_DIR / "species_configs_properties_calibration1.4.1.csv"
    if bundled_params.exists() and bundled_species.exists():
        return pd.read_csv(bundled_params, index_col=0), str(bundled_params), str(bundled_species)
    params_path = ensure_dataset_file("calibrated_constrained_parameters_calibration1.4.1.csv")
    species_path = ensure_dataset_file("species_configs_properties_calibration1.4.1.csv")
    df_configs = pd.read_csv(params_path, index_col=0)
    return df_configs, str(params_path), str(species_path)


@lru_cache(maxsize=1)
def _load_rcmip_seed_bundle() -> tuple[dict[str, Any], Any] | None:
    seed_path = APP_DATA_DIR / "rcmip_v510_fair_seed.npz"
    if not seed_path.exists():
        return None
    npz = np.load(seed_path, allow_pickle=False)
    meta = json.loads(str(npz["_meta"]))
    data = {k: npz[k].copy() for k in npz.files if k != "_meta"}
    npz.close()
    return meta, data


@lru_cache(maxsize=10)
def _get_rcmip_template_arrays(
    baseline_pathway: str, end_year: int
) -> tuple[dict[str, np.ndarray], dict[str, np.ndarray], dict[str, np.ndarray]]:
    """
    Load official RCMIP v5.1.0 baseline emissions, concentrations, and forcings once per (pathway, end_year).
    Prefers bundled pre-extracted seed (0 MB /tmp overhead, <5 ms load) and falls back to FaIR's Pooch RCMIP loader.
    """
    n_points = int(end_year - 1750)
    n_bounds = n_points + 1
    seed = _load_rcmip_seed_bundle()
    if seed is not None:
        meta, arrays = seed
        emis_map: dict[str, np.ndarray] = {}
        conc_map: dict[str, np.ndarray] = {}
        forc_map: dict[str, np.ndarray] = {}
        for sp in meta["species"]:
            mode = meta["modes"].get(sp)
            key = f"{baseline_pathway}|||{mode}|||{sp}"
            if key not in arrays:
                continue
            arr = arrays[key]
            if mode == "emissions":
                emis_map[sp] = arr[:n_points].copy()
            elif mode == "concentration":
                conc_map[sp] = arr[:n_bounds].copy()
            elif mode == "forcing":
                forc_map[sp] = arr[:n_bounds].copy()
        return emis_map, conc_map, forc_map

    _, _, species_path = _load_calibrated_ensemble_files()
    tpl = FAIR(ch4_method="Thornhill2021")
    tpl.define_time(1750, end_year, 1)
    tpl.define_scenarios([baseline_pathway])
    tpl.define_configs(["template"])
    species, properties = read_properties(species_path)
    tpl.define_species(species, properties)
    tpl.allocate()
    tpl.fill_species_configs(species_path)
    tpl.fill_from_rcmip()

    emis_map: dict[str, np.ndarray] = {}
    conc_map: dict[str, np.ndarray] = {}
    forc_map: dict[str, np.ndarray] = {}

    for sp in tpl.species:
        mode = tpl.properties_df.loc[sp, "input_mode"]
        if mode == "emissions":
            emis_map[sp] = tpl.emissions.loc[dict(scenario=baseline_pathway, specie=sp, config="template")].values.copy()
        elif mode == "concentration":
            conc_map[sp] = tpl.concentration.loc[dict(scenario=baseline_pathway, specie=sp, config="template")].values.copy()
        elif mode == "forcing":
            forc_map[sp] = tpl.forcing.loc[dict(scenario=baseline_pathway, specie=sp, config="template")].values.copy()

    return emis_map, conc_map, forc_map


def compute_forest_restoration_cdr(
    years: np.ndarray,
    restoration_pct: float,
    start_year: int,
    target_year: int,
) -> tuple[np.ndarray, np.ndarray]:
    """
    Compute additional forest restoration carbon removal (GtCO2/yr) and cumulative removal (GtCO2).
    - Scales by `restoration_pct / 100` of the documented 678 Mha sustainable restoration potential.
    - Applies ramp-up of planting deployment from start_year to target_year, logistic canopy
      maturation, biophysical pool saturation (C_sat = 210 GtCO2), and a 15% permanence/disturbance discount.
    - Strictly separated from baseline natural land sinks (zero double-counting).
    """
    effort = float(np.clip(restoration_pct / 100.0, 0.0, 1.0))
    if effort <= 0.0:
        zeros = np.zeros_like(years, dtype=float)
        return zeros, zeros

    max_rate = (
        RESTORATION_PARAMS["peak_annual_uptake_gtco2_yr"]
        * effort
        * RESTORATION_PARAMS["permanence_discount_factor"]
    )
    cap_pool = RESTORATION_PARAMS["saturation_pool_gtco2"] * effort
    tau_mid = RESTORATION_PARAMS["maturation_midpoint_years"]
    k = RESTORATION_PARAMS["maturation_steepness"]
    deploy_span = max(1.0, float(target_year - start_year))

    annual_cdr = np.zeros_like(years, dtype=float)
    cumulative_cdr = np.zeros_like(years, dtype=float)
    cum = 0.0

    for i, yr in enumerate(years):
        if yr <= start_year:
            rate = 0.0
        else:
            dt = float(yr - start_year)
            deploy_frac = min(1.0, dt / deploy_span)
            maturity_frac = 1.0 / (1.0 + np.exp(-k * (dt - tau_mid)))
            maturity_0 = 1.0 / (1.0 + np.exp(k * tau_mid))
            norm_maturity = max(0.0, (maturity_frac - maturity_0) / (1.0 - maturity_0))
            saturation_factor = max(0.0, 1.0 - (cum / max(cap_pool, 1e-6)))
            rate = max_rate * deploy_frac * norm_maturity * saturation_factor
        cum += rate
        annual_cdr[i] = rate
        cumulative_cdr[i] = cum

    return annual_cdr, cumulative_cdr


def _linear_ramp_factor(
    years: np.ndarray,
    reduction_pct: float,
    start_year: int,
    target_year: int,
) -> np.ndarray:
    """Linear ramp from 0% reduction at start_year to reduction_pct at target_year, held thereafter."""
    frac = float(np.clip(reduction_pct / 100.0, 0.0, 1.0))
    span = max(1.0, float(target_year - start_year))
    out = np.ones_like(years, dtype=float)
    for i, yr in enumerate(years):
        if yr <= start_year:
            out[i] = 1.0
        elif yr >= target_year:
            out[i] = 1.0 - frac
        else:
            progress = float(yr - start_year) / span
            out[i] = 1.0 - (frac * progress)
    return out


def run_fair_climate_scenario(req: ScenarioCreateRequest) -> dict[str, Any]:
    """
    Execute a calibrated, emissions-driven FaIR v2.2.5 ensemble simulation comparing
    the selected SSP baseline pathway against the user's mitigation & restoration scenario.
    """
    if req.target_year <= req.start_year:
        raise ValueError("target_year must be strictly greater than start_year")
    if req.end_year < req.target_year:
        raise ValueError("end_year must be >= target_year")

    df_configs, params_path, species_path = _load_calibrated_ensemble_files()
    step = max(1, len(df_configs) // req.ensemble_size)
    selected_configs = list(df_configs.index[::step])[: req.ensemble_size]

    emis_map, conc_map, forc_map = _get_rcmip_template_arrays(req.baseline_pathway, req.end_year)

    f = FAIR(ch4_method="Thornhill2021")
    f.define_time(1750, req.end_year, 1)
    f.define_scenarios([req.baseline_pathway, "custom_scenario"])
    f.define_configs(selected_configs)
    species, properties = read_properties(species_path)
    f.define_species(species, properties)
    f.allocate()
    f.fill_species_configs(species_path)

    for sp, arr in emis_map.items():
        fill(f.emissions, arr[:, None], specie=sp, scenario=req.baseline_pathway)
        fill(f.emissions, arr[:, None], specie=sp, scenario="custom_scenario")
    for sp, arr in conc_map.items():
        fill(f.concentration, arr[:, None], specie=sp, scenario=req.baseline_pathway)
        fill(f.concentration, arr[:, None], specie=sp, scenario="custom_scenario")
    for sp, arr in forc_map.items():
        fill(f.forcing, arr[:, None], specie=sp, scenario=req.baseline_pathway)
        fill(f.forcing, arr[:, None], specie=sp, scenario="custom_scenario")

    tp = f.timepoints.astype(float)

    # 1. Fossil & Industrial CO2 (CO2 FFI)
    co2_ffi_base = emis_map["CO2 FFI"].copy()
    co2_ramp = _linear_ramp_factor(tp, req.co2_reduction_pct, req.start_year, req.target_year)
    co2_ffi_scen = co2_ffi_base * co2_ramp
    fill(f.emissions, co2_ffi_scen[:, None], specie="CO2 FFI", scenario="custom_scenario")

    # 2. Methane (CH4)
    ch4_base = emis_map["CH4"].copy()
    ch4_ramp = _linear_ramp_factor(tp, req.ch4_reduction_pct, req.start_year, req.target_year)
    ch4_scen = ch4_base * ch4_ramp
    fill(f.emissions, ch4_scen[:, None], specie="CH4", scenario="custom_scenario")

    # 3. Nitrous Oxide (N2O)
    n2o_base = emis_map["N2O"].copy()
    n2o_ramp = _linear_ramp_factor(tp, req.n2o_reduction_pct, req.start_year, req.target_year)
    n2o_scen = n2o_base * n2o_ramp
    fill(f.emissions, n2o_scen[:, None], specie="N2O", scenario="custom_scenario")

    # 4. Deforestation Reduction + Biophysical Forest Restoration (CO2 AFOLU)
    afolu_base = emis_map["CO2 AFOLU"].copy()
    defor_ramp = _linear_ramp_factor(tp, req.deforestation_reduction_pct, req.start_year, req.target_year)
    afolu_after_defor = np.where(afolu_base > 0.0, afolu_base * defor_ramp, afolu_base)
    restoration_cdr, restoration_cum_cdr = compute_forest_restoration_cdr(
        tp, req.forest_restoration_pct, req.start_year, req.target_year
    )
    afolu_scen = afolu_after_defor - restoration_cdr
    fill(f.emissions, afolu_scen[:, None], specie="CO2 AFOLU", scenario="custom_scenario")

    # 5. Clean energy / fossil transition co-emitted aerosols & precursors
    clean_share = float(np.clip(0.5 * req.renewable_transition_pct + 0.5 * (100.0 - req.fossil_fuel_dependence_pct), 0.0, 100.0))
    aerosol_ramp = _linear_ramp_factor(tp, 0.75 * clean_share, req.start_year, req.target_year)
    for co_specie in ["Sulfur", "BC", "NOx", "CO", "VOC"]:
        if co_specie in emis_map:
            fill(f.emissions, (emis_map[co_specie] * aerosol_ramp)[:, None], specie=co_specie, scenario="custom_scenario")

    f.override_defaults(params_path)
    initialise(f.concentration, f.species_configs["baseline_concentration"])
    initialise(f.forcing, 0)
    initialise(f.temperature, 0)
    initialise(f.cumulative_emissions, 0)
    initialise(f.airborne_emissions, 0)

    f.run(progress=False)

    tb = f.timebounds.astype(int)
    tp_int = np.floor(tp).astype(int)
    tb_mask = tb >= 2000
    tp_mask = tp_int >= 2000

    years_tb = tb[tb_mask].tolist()
    years_tp = tp_int[tp_mask].tolist()

    def _extract_quantiles(da_scen_config: Any, mask: np.ndarray) -> dict[str, list[float]]:
        sub = da_scen_config.isel(timebounds=mask) if "timebounds" in da_scen_config.dims else da_scen_config.isel(timepoints=mask)
        qs = sub.quantile([0.05, 0.17, 0.50, 0.83, 0.95], dim="config")
        return {
            "p05": [round(float(v), 4) for v in qs.sel(quantile=0.05).values],
            "p17": [round(float(v), 4) for v in qs.sel(quantile=0.17).values],
            "median": [round(float(v), 4) for v in qs.sel(quantile=0.50).values],
            "p83": [round(float(v), 4) for v in qs.sel(quantile=0.83).values],
            "p95": [round(float(v), 4) for v in qs.sel(quantile=0.95).values],
        }

    def _temp_anom(scen_name: str) -> Any:
        t_raw = f.temperature.sel(scenario=scen_name, layer=0)
        pi_ref = t_raw.sel(timebounds=slice(1850, 1900)).mean(dim="timebounds")
        return t_raw - pi_ref

    temp_base_da = _temp_anom(req.baseline_pathway)
    temp_scen_da = _temp_anom("custom_scenario")
    temp_delta_da = temp_scen_da - temp_base_da

    co2_conc_base = _extract_quantiles(f.concentration.sel(scenario=req.baseline_pathway, specie="CO2"), tb_mask)
    co2_conc_scen = _extract_quantiles(f.concentration.sel(scenario="custom_scenario", specie="CO2"), tb_mask)
    ch4_conc_base = _extract_quantiles(f.concentration.sel(scenario=req.baseline_pathway, specie="CH4"), tb_mask)
    ch4_conc_scen = _extract_quantiles(f.concentration.sel(scenario="custom_scenario", specie="CH4"), tb_mask)
    erf_base = _extract_quantiles(f.forcing_sum.sel(scenario=req.baseline_pathway), tb_mask)
    erf_scen = _extract_quantiles(f.forcing_sum.sel(scenario="custom_scenario"), tb_mask)

    temp_base_q = _extract_quantiles(temp_base_da, tb_mask)
    temp_scen_q = _extract_quantiles(temp_scen_da, tb_mask)
    temp_delta_q = _extract_quantiles(temp_delta_da, tb_mask)

    co2_total_base = co2_ffi_base + afolu_base
    co2_total_scen = co2_ffi_scen + afolu_scen

    cum_base_all = np.cumsum(co2_total_base)
    cum_scen_all = np.cumsum(co2_total_scen)

    airborne_base_q = _extract_quantiles(f.airborne_emissions.sel(scenario=req.baseline_pathway, specie="CO2"), tb_mask)
    airborne_scen_q = _extract_quantiles(f.airborne_emissions.sel(scenario="custom_scenario", specie="CO2"), tb_mask)

    cum_base_tb = np.concatenate([[0.0], cum_base_all])[tb_mask]
    cum_scen_tb = np.concatenate([[0.0], cum_scen_all])[tb_mask]
    sink_base = np.maximum(0.0, cum_base_tb - np.array(airborne_base_q["median"]))
    sink_scen = np.maximum(0.0, cum_scen_tb - np.array(airborne_scen_q["median"]))

    base_meta = BASELINE_PATHWAY_META[req.baseline_pathway]

    return {
        "model": "FaIR v2.2.5 (Finite-amplitude Impulse Response)",
        "calibration": "IPCC AR6 WG1 Constrained Ensemble (calibration v1.4.1)",
        "ensemble_members": len(selected_configs),
        "baseline_pathway": {
            "id": req.baseline_pathway,
            "label": base_meta["label"],
            "description": base_meta["description"],
        },
        "assumptions": {
            "emissions_ramp": (
                f"Linear reduction from 0% in {req.start_year} to target reduction in {req.target_year}, "
                f"held constant relative to {req.baseline_pathway.upper()} through {req.end_year}."
            ),
            "co2_reduction_pct": req.co2_reduction_pct,
            "ch4_reduction_pct": req.ch4_reduction_pct,
            "n2o_reduction_pct": req.n2o_reduction_pct,
            "deforestation_reduction_pct": req.deforestation_reduction_pct,
            "forest_restoration_pct": req.forest_restoration_pct,
            "forest_restoration_model": RESTORATION_PARAMS,
            "aerosol_coemission_coupling": (
                "Fossil transition (renewable_transition_pct & fossil_fuel_dependence_pct) reduces co-emitted "
                "Sulfur, BC, NOx, CO, and VOC aerosols at 75% proportionality, capturing aerosol unmasking in ERF."
            ),
            "spatial_limitation": (
                "FaIR is a 0-D global energy-balance & carbon-cycle impulse response model. "
                "Any globe visualization uses empirical GISTEMP spatial warming ratios pattern-scaled by FaIR global ΔT "
                "and is explicitly labelled as a Model-Informed Approximation, NOT a dynamical CMIP6 GCM simulation."
            ),
        },
        "years_timebounds": years_tb,
        "years_timepoints": years_tp,
        "units": {
            "temperature_anomaly": "°C (rel. 1850–1900)",
            "co2_emissions": "GtCO₂/yr",
            "ch4_emissions": "MtCH₄/yr",
            "co2_concentration": "ppm",
            "ch4_concentration": "ppb",
            "cumulative_co2": "GtCO₂ (since 1750)",
            "radiative_forcing": "W/m²",
            "restoration_removal": "GtCO₂/yr",
        },
        "summary": {
            "baseline_2050_temp_c": temp_base_q["median"][years_tb.index(2050)] if 2050 in years_tb else None,
            "scenario_2050_temp_c": temp_scen_q["median"][years_tb.index(2050)] if 2050 in years_tb else None,
            "baseline_end_temp_c": temp_base_q["median"][-1],
            "baseline_end_temp_p05": temp_base_q["p05"][-1],
            "baseline_end_temp_p95": temp_base_q["p95"][-1],
            "scenario_end_temp_c": temp_scen_q["median"][-1],
            "scenario_end_temp_p05": temp_scen_q["p05"][-1],
            "scenario_end_temp_p95": temp_scen_q["p95"][-1],
            "avoided_warming_end_c": round(temp_base_q["median"][-1] - temp_scen_q["median"][-1], 3),
            "baseline_end_co2_ppm": round(co2_conc_base["median"][-1], 1),
            "scenario_end_co2_ppm": round(co2_conc_scen["median"][-1], 1),
            "cumulative_restoration_cdr_gtco2": round(float(restoration_cum_cdr[-1]), 1),
            "peak_annual_restoration_gtco2_yr": round(float(np.max(restoration_cdr)), 2),
        },
        "series": {
            "temperature_anomaly": {
                "baseline": temp_base_q,
                "scenario": temp_scen_q,
                "delta": temp_delta_q,
            },
            "co2_concentration": {
                "baseline": co2_conc_base,
                "scenario": co2_conc_scen,
            },
            "ch4_concentration": {
                "baseline": ch4_conc_base,
                "scenario": ch4_conc_scen,
            },
            "effective_radiative_forcing": {
                "baseline": erf_base,
                "scenario": erf_scen,
            },
            "emissions": {
                "co2_total_baseline": [round(float(v), 3) for v in co2_total_base[tp_mask]],
                "co2_total_scenario": [round(float(v), 3) for v in co2_total_scen[tp_mask]],
                "co2_ffi_baseline": [round(float(v), 3) for v in co2_ffi_base[tp_mask]],
                "co2_ffi_scenario": [round(float(v), 3) for v in co2_ffi_scen[tp_mask]],
                "co2_afolu_baseline": [round(float(v), 3) for v in afolu_base[tp_mask]],
                "co2_afolu_scenario": [round(float(v), 3) for v in afolu_scen[tp_mask]],
                "ch4_baseline": [round(float(v), 2) for v in ch4_base[tp_mask]],
                "ch4_scenario": [round(float(v), 2) for v in ch4_scen[tp_mask]],
            },
            "cumulative_co2": {
                "baseline": [round(float(v), 1) for v in cum_base_all[tp_mask]],
                "scenario": [round(float(v), 1) for v in cum_scen_all[tp_mask]],
            },
            "forest_restoration": {
                "annual_removal_gtco2_yr": [round(float(v), 3) for v in restoration_cdr[tp_mask]],
                "cumulative_removal_gtco2": [round(float(v), 2) for v in restoration_cum_cdr[tp_mask]],
            },
            "carbon_cycle_response": {
                "airborne_co2_gtco2_baseline": [round(float(v), 1) for v in airborne_base_q["median"]],
                "airborne_co2_gtco2_scenario": [round(float(v), 1) for v in airborne_scen_q["median"]],
                "cumulative_sink_gtco2_baseline": [round(float(v), 1) for v in sink_base],
                "cumulative_sink_gtco2_scenario": [round(float(v), 1) for v in sink_scen],
            },
        },
    }
