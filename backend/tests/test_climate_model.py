import numpy as np
import pytest

from app.schemas import ScenarioCreateRequest
from app.services.climate_model_service import compute_forest_restoration_cdr, run_fair_climate_scenario


def test_restoration_cdr_saturation_and_zero_effort():
    years = np.arange(2020, 2101)
    zero_ann, zero_cum = compute_forest_restoration_cdr(years, 0.0, 2025, 2050)
    assert np.all(zero_ann == 0.0)
    assert np.all(zero_cum == 0.0)

    half_ann, half_cum = compute_forest_restoration_cdr(years, 50.0, 2025, 2050)
    full_ann, full_cum = compute_forest_restoration_cdr(years, 100.0, 2025, 2050)
    assert half_ann[years == 2025][0] == 0.0
    assert np.max(half_ann) > 0.5
    assert half_cum[-1] < full_cum[-1]
    assert full_cum[-1] <= 210.0  # Respects biophysical saturation ceiling


def test_fair_scenario_execution_with_default_fifty_percent_levers():
    req = ScenarioCreateRequest(
        name="50/50/50 Mitigation Test",
        baseline_pathway="ssp245",
        start_year=2025,
        target_year=2050,
        end_year=2100,
        co2_reduction_pct=50.0,
        ch4_reduction_pct=50.0,
        forest_restoration_pct=50.0,
        ensemble_size=25,
    )
    res = run_fair_climate_scenario(req)
    summary = res["summary"]

    # Real physics assertions: SSP2-4.5 baseline ends warmer than mitigated scenario
    assert summary["baseline_end_temp_c"] > summary["scenario_end_temp_c"]
    assert summary["avoided_warming_end_c"] > 0.3
    assert summary["baseline_end_co2_ppm"] > summary["scenario_end_co2_ppm"]
    assert summary["cumulative_restoration_cdr_gtco2"] > 20.0

    # Uncertainty intervals properly ordered (p05 <= p17 <= median <= p83 <= p95)
    t_scen = res["series"]["temperature_anomaly"]["scenario"]
    for i in range(len(res["years_timebounds"])):
        assert t_scen["p05"][i] <= t_scen["p17"][i] <= t_scen["median"][i] <= t_scen["p83"][i] <= t_scen["p95"][i]

    # Exact linear ramp check at 2050 on CO2 FFI (50% cut relative to baseline)
    years_tp = res["years_timepoints"]
    idx_2050 = years_tp.index(2050)
    ffi_base = res["series"]["emissions"]["co2_ffi_baseline"][idx_2050]
    ffi_scen = res["series"]["emissions"]["co2_ffi_scenario"][idx_2050]
    assert abs((ffi_scen / ffi_base) - 0.5) < 0.01


def test_scenario_input_validation_rejects_invalid_year_order():
    req = ScenarioCreateRequest(start_year=2035, target_year=2030, end_year=2100)
    with pytest.raises(ValueError):
        run_fair_climate_scenario(req)
