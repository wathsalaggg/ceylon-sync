"""Tests for integer-cents money calculations and formatting."""

from decimal import Decimal
import pytest

from app.core.money import from_rupees_str, percent_of, to_display


def test_from_rupees_str_standard() -> None:
    assert from_rupees_str("1750") == 175000
    assert from_rupees_str("1750.00") == 175000
    assert from_rupees_str("1750.50") == 175050
    assert from_rupees_str("1,750.50") == 175050
    assert from_rupees_str("0") == 0
    assert from_rupees_str("0.00") == 0
    assert from_rupees_str("0.05") == 5
    assert from_rupees_str("0.5") == 50


def test_from_rupees_str_prefixes_and_spaces() -> None:
    assert from_rupees_str("Rs 1,750.00") == 175000
    assert from_rupees_str("Rs. 1,750.00") == 175000
    assert from_rupees_str("  Rs 1,750.50  ") == 175050
    assert from_rupees_str("LKR 2,500.25") == 250025
    assert from_rupees_str("රු 1,750.00") == 175000
    assert from_rupees_str("ரூ 1,750.00") == 175000


def test_from_rupees_str_invalid() -> None:
    with pytest.raises(ValueError):
        from_rupees_str("")
    with pytest.raises(ValueError):
        from_rupees_str("   ")
    with pytest.raises(ValueError):
        from_rupees_str("Rs")
    with pytest.raises(ValueError):
        from_rupees_str("invalid")
    with pytest.raises(ValueError):
        from_rupees_str("12.345")  # more than 2 decimal digits


def test_to_display() -> None:
    assert to_display(175000) == "Rs 1,750.00"
    assert to_display(0) == "Rs 0.00"
    assert to_display(5) == "Rs 0.05"
    assert to_display(50) == "Rs 0.50"
    assert to_display(123456789) == "Rs 1,234,567.89"
    assert to_display(-5000) == "-Rs 50.00"
    assert to_display(175000, currency="LKR") == "LKR 1,750.00"


def test_percent_of_exact() -> None:
    assert percent_of(10000, 8) == 800
    assert percent_of(10000, 12) == 1200
    assert percent_of(10000, 3) == 300
    assert percent_of(0, 8) == 0
    assert percent_of(10000, 0) == 0


def test_percent_of_round_half_up() -> None:
    # 1005 * 0.08 = 80.4 -> 80
    assert percent_of(1005, 8) == 80
    # 1015 * 0.08 = 81.2 -> 81
    assert percent_of(1015, 8) == 81
    # 125 * 0.10 = 12.5 -> rounds up to 13
    assert percent_of(125, 10) == 13
    # 350 * 0.05 = 17.5 -> rounds up to 18
    assert percent_of(350, 5) == 18
    # Decimal input
    assert percent_of(10000, Decimal("8.5")) == 850


def test_from_rupees_str_handles_dotted_prefixes_and_trailing_dot() -> None:
    assert from_rupees_str("රු. 1,750") == 175000
    assert from_rupees_str("ரூ. 2,500.25") == 250025
    assert from_rupees_str("LKR. 100") == 10000
    assert from_rupees_str("Rs. 1750.") == 175000
