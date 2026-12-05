"""Factory payment slip vision extraction using Gemini Vision."""

import mimetypes
from pathlib import Path
from google.genai import types
from pydantic import BaseModel, Field

from app.ai.client import get_client
from app.ai.models import VISION_MODEL


class FactorySlipItem(BaseModel):
    """Extracted line item from a tea factory leaf delivery / payment slip."""

    date: str = Field(description="Delivery date (YYYY-MM-DD or date written on the slip)")
    kg: float = Field(ge=0.0, description="Green leaf weight accepted by factory in kilograms")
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
   - date: YYYY-MM-DD
   - kg: Green leaf weight accepted as a number
   - rate: Rupee rate per kg (or null if not shown)
   - amount: Total rupee amount (or null if not shown)
   - confidence: Numeric score 0.0 to 1.0
   - raw_text: Raw text visible for the entry
3. Do not guess illegible numbers.
"""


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
