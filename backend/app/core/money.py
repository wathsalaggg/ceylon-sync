"""Integer-cents money arithmetic and formatting helpers.

CRITICAL RULE:
Monetary values in Ceylon Sync are ALWAYS represented as integer cents (e.g. Rs 1,750.00 = 175000).
Never use floats for financial calculations to prevent IEEE-754 precision errors.
"""

from decimal import Decimal, ROUND_HALF_UP
import re

# Currency prefixes and symbols that can be parsed
_PREFIX_PATTERN = re.compile(r"^(?:rs|lkr|රු|ரூ)\.?\s*", re.IGNORECASE)


def from_rupees_str(val: str) -> int:
    """Parse a rupee amount string into integer cents.

    Supports formats like:
      - '1750' -> 175000
      - '1750.00' -> 175000
      - 'Rs 1,750.50' -> 175050
      - 'LKR 2,500.25' -> 250025

    Raises:
        ValueError: If val is empty, malformed, or has more than 2 decimal places.
    """
    if not val:
        raise ValueError("Cannot parse empty string as rupee amount")

    cleaned = val.strip()
    if not cleaned:
        raise ValueError("Cannot parse whitespace string as rupee amount")

    # Remove recognized currency prefix
    cleaned = _PREFIX_PATTERN.sub("", cleaned).strip()

    # Remove commas
    cleaned = cleaned.replace(",", "")

    if not cleaned:
        raise ValueError(f"No numeric value found in '{val}'")

    # Match numeric format: optional sign, digits, optional decimal point and up to 2 decimal digits
    # A trailing dot with no cents ("1750.") is common on handwritten slips.
    if cleaned.endswith("."):
        cleaned = cleaned[:-1]
    match = re.fullmatch(r"[-+]?\d+(?:\.\d{1,2})?", cleaned)
    if not match:
        raise ValueError(f"Invalid rupee currency string format: '{val}'")

    # Parse with Decimal to avoid any float inaccuracy
    d = Decimal(cleaned)
    cents_decimal = (d * Decimal("100")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    return int(cents_decimal)


def to_display(cents: int, currency: str = "Rs") -> str:
    """Format an integer-cents amount as a standard display string.

    Examples:
      - 175000 -> 'Rs 1,750.00'
      - 50 -> 'Rs 0.50'
      - 0 -> 'Rs 0.00'
      - -5000 -> '-Rs 50.00'
    """
    is_negative = cents < 0
    abs_cents = abs(cents)
    rupees = abs_cents // 100
    fraction = abs_cents % 100

    formatted = f"{rupees:,}.{fraction:02d}"
    if is_negative:
        return f"-{currency} {formatted}"
    return f"{currency} {formatted}"


def percent_of(amount_cents: int, pct: int | float | Decimal) -> int:
    """Calculate percentage of an integer-cents amount using ROUND_HALF_UP.

    Args:
        amount_cents: Base amount in integer cents.
        pct: Percentage (e.g. 8 for 8%).

    Returns:
        Resulting amount in integer cents.
    """
    if amount_cents == 0:
        return 0

    pct_decimal = Decimal(str(pct))
    if pct_decimal == Decimal("0"):
        return 0

    amount_dec = Decimal(amount_cents)
    result = (amount_dec * pct_decimal / Decimal("100")).quantize(
        Decimal("1"), rounding=ROUND_HALF_UP
    )
    return int(result)
