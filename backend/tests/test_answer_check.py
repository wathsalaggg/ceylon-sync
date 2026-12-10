"""Unit tests for the estate agent answer number check (pure code, no model)."""

from app.ai.answer_check import (
    check_answer_numbers,
    extract_numbers,
    normalise_number,
    safe_message,
)

TOP = [
    {"worker_no": "W007", "name": "Selvakumar", "total_kg": 653.4, "days_present": 26,
     "avg_kg_per_day": 25.13, "rank": 1},
    {"worker_no": "W004", "name": "Chamil", "total_kg": 628.9, "days_present": 25,
     "avg_kg_per_day": 25.16, "rank": 2},
]
PAYROLL = {"gross_cents": 45518700, "gross_display": "Rs 455,187.00", "etf_cents": 1006425,
           "worker_count": 12, "total_leaf_kg": 5708.0}


def test_normalise_number() -> None:
    assert normalise_number("1,234.50") == "1234.5"
    assert normalise_number("5708.0") == "5708"
    assert normalise_number("455,187.00") == "455187"
    assert normalise_number("03") == "3"
    assert normalise_number("0.50") == "0.5"


def test_extract_numbers_formats() -> None:
    assert extract_numbers("Rs 1,234.50 and 653.4 kg, 12 workers, up 8%.") == ["1,234.50", "653.4", "12", "8"]
    assert extract_numbers("Rs.1,234 or LKR500") == ["1,234", "500"]
    # Sinhala / Tamil text glued to numbers
    assert extract_numbers("කිලෝ 653.4ක් නෙළා ඇත") == ["653.4"]
    assert extract_numbers("மொத்தம் 653.4 கிலோ") == ["653.4"]


def test_extract_skips_worker_ids_and_list_markers() -> None:
    assert extract_numbers("W007 and C004 lead EST-DEMO-01") == []
    assert extract_numbers("1. W007: 653.4 kg\n2. W004: 628.9 kg") == ["653.4", "628.9"]


def test_good_answer_verified() -> None:
    r = check_answer_numbers("Top is W007 (Selvakumar) with 653.4 kg over 26 days, 25.13 kg a day.", [TOP])
    assert r.verified and r.unverified_numbers == []


def test_invented_number_not_verified() -> None:
    r = check_answer_numbers("Selvakumar plucked 700.2 kg.", [TOP])
    assert not r.verified
    assert r.unverified_numbers == ["700.2"]


def test_mixed_good_and_invented() -> None:
    r = check_answer_numbers("Gross is Rs 455,187.00 for 12 workers; net is Rs 410,000.", [PAYROLL])
    assert not r.verified
    assert r.unverified_numbers == ["410,000"]


def test_cents_values_accepted_as_rupees() -> None:
    # gross_cents 45518700 -> Rs 455,187 ; etf_cents 1006425 -> Rs 10,064.25 or ~10,064
    for text in ("Gross pay Rs 455,187.", "Gross pay Rs 455187.00", "ETF is Rs 10,064.25", "ETF about Rs 10,064"):
        assert check_answer_numbers(text, [PAYROLL]).verified, text
    # raw cents value is a tool value too, but a wrong rupee figure is not
    assert not check_answer_numbers("ETF is Rs 10,065.25", [PAYROLL]).verified


def test_trailing_zero_and_comma_normalisation() -> None:
    assert check_answer_numbers("Total leaf 5,708 kg (5708.0).", [PAYROLL]).verified
    assert check_answer_numbers("Total leaf 5,708.00 kg.", [PAYROLL]).verified


def test_display_strings_in_results() -> None:
    res = {"money_in_display": "Rs 1,436,726.00", "by_category": {"tea factory": "Rs 1,012,410.00"}}
    assert check_answer_numbers("Money in Rs 1,436,726.00, tea factory Rs 1,012,410.", [res]).verified


def test_percent_and_negative_values() -> None:
    res = {"blocks": [{"block": "C", "vs_estate_pct": -5.3}], "price_change_pct": {"C5": 1.7}}
    assert check_answer_numbers("Block C is 5.3% below average; C5 price up 1.7%.", [res]).verified
    assert not check_answer_numbers("Block C is 6% below average.", [res]).verified


def test_numbers_from_question_allowed() -> None:
    r = check_answer_numbers("Here are the top 2 pluckers: W007 653.4 kg, W004 628.9 kg.", [TOP],
                             question="Show me the top 2 pluckers")
    assert r.verified
    # tool args count too
    r2 = check_answer_numbers("Top 2: 653.4 kg and 628.9 kg.", [TOP], tool_args=[{"limit": 2}])
    assert r2.verified


def test_no_tools_with_numbers_not_verified() -> None:
    r = check_answer_numbers("You have 12 workers.", [])
    assert not r.verified and r.unverified_numbers == ["12"]
    # a number echoed from the question is still fine without tools
    assert check_answer_numbers("You asked about block 3.", [], question="what about block 3?").verified


def test_no_numbers_is_verified() -> None:
    assert check_answer_numbers("Hello, I am your estate office assistant.", []).verified


def test_dates_in_results() -> None:
    res = {"best_day": {"date": "2026-03-06", "harvest_kg": 253.3}}
    assert check_answer_numbers("Best day was 2026-03-06 with 253.3 kg.", [res]).verified
    assert check_answer_numbers("Best day was 6 March 2026.", [res]).verified


def test_safe_message_languages() -> None:
    assert "could not check" in safe_message("en")
    assert "පරීක්ෂා" in safe_message("si")
    assert "சரிபார்க்க" in safe_message("ta")
    assert safe_message(None) == safe_message("en")
    assert safe_message("si-LK") == safe_message("si")
    for lang in ("en", "si", "ta"):
        assert extract_numbers(safe_message(lang)) == []


def test_extra_allowed_only_with_tools() -> None:
    assert check_answer_numbers("EPF (8%) is Rs 455,187.", [PAYROLL], extra_allowed=["8"]).verified
    assert not check_answer_numbers("EPF (8%) is Rs 455,187.", [PAYROLL]).verified
    assert not check_answer_numbers("EPF is 8%.", [], extra_allowed=["8"]).verified
