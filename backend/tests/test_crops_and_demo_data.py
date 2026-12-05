"""Tests for crop profiles and the fictional cinnamon and buyer demo datasets."""

import pytest

from app.core.crops import CROP_PROFILES, DEMO_PLOTS, get_crop_profile
from app.data.buyers import load_demo_buyers
from app.data.cinnamon_loader import compute_demo_cinnamon_payroll, load_demo_cinnamon
from app.data.loader import load_demo_estate


def test_crop_profiles_cover_tea_and_cinnamon() -> None:
    assert set(CROP_PROFILES) == {"tea", "cinnamon"}
    assert "C5" in get_crop_profile("cinnamon").grades
    with pytest.raises(ValueError):
        get_crop_profile("rubber")


def test_every_demo_plot_has_a_known_crop() -> None:
    assert {p.crop for p in DEMO_PLOTS} == {"tea", "cinnamon"}


def test_tea_workers_are_assigned_to_blocks() -> None:
    blocks = {w.block for w in load_demo_estate().workers}
    assert blocks == {"A", "B", "C"}


def test_demo_cinnamon_land_loads_and_is_fictional() -> None:
    land = load_demo_cinnamon()
    assert land.crop == "cinnamon"
    assert len(land.peelers) == 6
    assert "Demo" in land.land_name


def test_demo_cinnamon_payroll_is_integer_cents_and_fully_priced() -> None:
    slips = compute_demo_cinnamon_payroll()
    assert len(slips) == 6
    for slip in slips:
        assert isinstance(slip.gross, int) and isinstance(slip.net, int)
        assert slip.unpriced_grades == []
        assert slip.net <= slip.gross


def test_demo_cinnamon_payroll_share_model() -> None:
    land = load_demo_cinnamon()
    share_rules = land.rules.model_copy(update={"pay_model": "share"})
    for slip in compute_demo_cinnamon_payroll(rules=share_rules):
        assert slip.gross == pytest.approx(slip.sale_value_cents * 0.5, abs=len(slip.grade_lines))


def test_demo_buyers_cover_both_crops() -> None:
    buyers = load_demo_buyers().buyers
    assert {b.type for b in buyers} == {"tea_factory", "cinnamon_collector", "cinnamon_exporter"}
    exporter = next(b for b in buyers if b.type == "cinnamon_exporter")
    assert any(d.paid_cents < d.amount_cents for d in exporter.deliveries), "demo needs an unpaid delivery"
    for b in buyers:
        for d in b.deliveries:
            assert d.paid_cents <= d.amount_cents
