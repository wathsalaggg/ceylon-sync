"""Factory payment slip vision extraction using Gemini Vision."""

from datetime import date as _date
from google.genai import types
from pydantic import BaseModel, Field

from app.ai.client import get_client
from app.ai.models import VISION_MODEL


class FactorySlipItem(BaseModel):
    """Extracted line item from a tea factory leaf delivery / payment slip."""

    date: str | None = Field(
        default=None,
        description="Delivery date as YYYY-MM-DD, or null if the date cannot be read",
    )
    kg: float | None = Field(
        default=None,
        description="Green leaf weight accepted (net, after deductions) in kilograms, or null if unreadable",
    )
    delivered_kg: float | None = Field(
        default=None,
        description="Gross green leaf weight delivered before deductions in kilograms, or null if not shown",
    )
    rate: float | None = Field(
        default=None,
        description="Payment rate per kg in Sri Lankan Rupees (e.g. 180.0)",
    )
    amount: float | None = Field(
        default=None,
        description="Total rupee amount recorded on slip for this weight",
    )
    confidence: float = Field(
        ge=0.0,
        le=1.0,
        description="OCR legibility confidence score between 0.0 and 1.0",
    )
    raw_text: str = Field(default="", description="Original handwritten or printed text line")
    has_correction: bool = Field(
        default=False,
        description="Whether this entry has a visible correction, smudge, strike-through, or overwritten number",
    )


class FactorySlipExtraction(BaseModel):
    """Container for extracted factory payment slip records."""

    factory_name: str | None = Field(default=None, description="Name of the receiving tea factory")
    slip_no: str | None = Field(default=None, description="Invoice or receipt number")
    slips: list[FactorySlipItem] = Field(
        default_factory=list,
        description="Extracted daily delivery records",
    )


PROMPT_FACTORY_SLIP = """You are an expert OCR document extractor specialized in Sri Lankan tea factory leaf delivery slips and receipts.
Extract the delivery date, accepted leaf kilograms (දළු කිලෝ / கொழுந்து கிலோ), rate per kg, and amount.

Instructions:
1. Extract factory name, slip/invoice number if visible.
2. Extract each delivery entry:
   - date: YYYY-MM-DD, or null if the date is not readable
   - kg: Green leaf weight ACCEPTED by the factory (net, after deductions) as a number, or null if unreadable
   - delivered_kg: Gross weight delivered before deductions (or null if not shown)
   - rate: Rupee rate per kg (or null if not shown)
   - amount: Total rupee amount (or null if not shown)
   - confidence: Numeric score 0.0 to 1.0 reflecting your legibility confidence for this entry
   - raw_text: Raw text visible for the entry
   - has_correction: true if any number or cell in the entry is crossed out, overwritten, altered, or smudged
3. CRITICAL RESPONSIBLE AI RULE: Do not guess illegible numbers. If a weight or date is obscured or
   illegible, set it to null and give a low confidence (< 0.50). If a number is crossed out and
   corrected, extract the final intended value but ALWAYS set has_correction to true.
"""

# Review rules: the AI reads, code decides what a person must check.
CONFIDENCE_THRESHOLD = 0.85
# One estate's green leaf delivery to a factory in a single day. The demo estate
# sends about 180-260 kg a day; anything above this is almost certainly a misread.
MAX_SLIP_DAILY_KG = 2000.0
# Accepted (net) weight can only be lower than delivered (gross) weight. Allow a
# little scale noise before treating "accepted > delivered" as a misread.
ACCEPTED_OVER_DELIVERED_TOLERANCE_KG = 1.0


class SlipRowReview(BaseModel):
    """Review verdict for one factory slip row."""

    date: str | None = Field(default=None, description="Slip date as read (may be unreadable)")
    kg: float | None = Field(default=None, description="Accepted kg as read")
    confidence: float = Field(ge=0.0, le=1.0, description="AI confidence for this row")
    has_correction: bool = Field(default=False, description="Visible correction on the slip")
    needs_review: bool = Field(default=False, description="Whether a person must check this row")
    review_codes: list[str] = Field(
        default_factory=list,
        description="Machine-readable reason codes (for UI translation)",
    )
    review_reasons: list[str] = Field(
        default_factory=list,
        description="Human-readable reasons why this row needs checking",
    )


def _is_iso_date(value: str | None) -> bool:
    if not value:
        return False
    try:
        _date.fromisoformat(value.strip())
    except ValueError:
        return False
    return len(value.strip()) == 10


def compute_slip_review(
    *,
    date: str | None,
    kg: float | None,
    confidence: float,
    has_correction: bool = False,
    delivered_kg: float | None = None,
) -> tuple[list[str], list[str]]:
    """Return (codes, reasons) for a slip row; empty lists mean the row can be trusted.

    Rules:
      1. confidence < 0.85
      2. visible correction (crossed out, overwritten, smudged)
      3. accepted kg missing / unreadable
      4. accepted kg negative
      5. accepted kg above MAX_SLIP_DAILY_KG
      6. accepted kg more than delivered kg (beyond ACCEPTED_OVER_DELIVERED_TOLERANCE_KG)
      7. date missing or not a real YYYY-MM-DD date
    """
    codes: list[str] = []
    reasons: list[str] = []

    def add(code: str, reason: str) -> None:
        codes.append(code)
        reasons.append(reason)

    if confidence < CONFIDENCE_THRESHOLD:
        add("low_confidence", f"Low AI confidence ({confidence:.2f} < {CONFIDENCE_THRESHOLD})")
    if has_correction:
        add("correction", "Correction on the slip (crossed out, overwritten, or smudged number)")
    if kg is None:
        add("kg_missing", "Accepted kg is missing or unreadable")
    elif kg < 0:
        add("kg_negative", f"Accepted kg is negative ({kg:g} kg)")
    elif kg > MAX_SLIP_DAILY_KG:
        add("kg_too_high", f"Accepted kg ({kg:g} kg) is above the daily limit of {MAX_SLIP_DAILY_KG:g} kg")
    if (
        kg is not None
        and delivered_kg is not None
        and kg > delivered_kg + ACCEPTED_OVER_DELIVERED_TOLERANCE_KG
    ):
        add(
            "accepted_over_delivered",
            f"Accepted kg ({kg:g}) is more than delivered kg ({delivered_kg:g})",
        )
    if not _is_iso_date(date):
        add("date_unreadable", "Delivery date is missing or not readable")

    return codes, reasons


def review_slip_row(
    *,
    date: str | None,
    kg: float | None,
    confidence: float = 1.0,
    has_correction: bool = False,
    delivered_kg: float | None = None,
) -> SlipRowReview:
    """Build the review verdict for one slip row."""
    codes, reasons = compute_slip_review(
        date=date,
        kg=kg,
        confidence=confidence,
        has_correction=has_correction,
        delivered_kg=delivered_kg,
    )
    return SlipRowReview(
        date=date,
        kg=kg,
        confidence=confidence,
        has_correction=has_correction,
        needs_review=bool(codes),
        review_codes=codes,
        review_reasons=reasons,
    )


def review_slip_item(item: FactorySlipItem) -> SlipRowReview:
    """Review a row read by Gemini from a slip photo."""
    return review_slip_row(
        date=item.date,
        kg=item.kg,
        confidence=item.confidence,
        has_correction=item.has_correction,
        delivered_kg=item.delivered_kg,
    )


def extract_factory_slip_bytes(
    image_bytes: bytes,
    mime_type: str = "image/jpeg",
    client=None,
) -> FactorySlipExtraction:
    """Extract structured data from factory slip image bytes."""
    if not image_bytes:
        raise ValueError("Image bytes cannot be empty")

    if client is None:
        client = get_client()

    image_part = types.Part.from_bytes(
        data=image_bytes,
        mime_type=mime_type,
    )

    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        response_schema=FactorySlipExtraction,
    )

    response = client.models.generate_content(
        model=VISION_MODEL,
        contents=[image_part, PROMPT_FACTORY_SLIP],
        config=config,
    )

    response_text = response.text
    if not response_text:
        raise ValueError("Empty response received from Gemini model.")

    return FactorySlipExtraction.model_validate_json(response_text)
