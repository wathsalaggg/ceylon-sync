"""Checkroll vision extraction and validation logic using Gemini Vision."""

import mimetypes
from pathlib import Path
from typing import Sequence
from google.genai import types
from pydantic import BaseModel, Field

from app.ai.client import get_client
from app.ai.models import VISION_MODEL


class CheckrollRow(BaseModel):
    """Structured record for a single checkroll worker row."""

    worker_no: str = Field(description="Worker ID / badge number from the checkroll")
    name: str = Field(description="Worker name in original script (Sinhala/Tamil) or English")
    date: str = Field(description="Date string (YYYY-MM-DD) or day number recorded in the checkroll")
    kg: float | None = Field(
        default=None,
        description="Plucked green leaf kilograms (float/number), or null if unreadable or absent",
    )
    present: bool = Field(default=True, description="Whether worker is marked present")
    confidence: float = Field(
        ge=0.0,
        le=1.0,
        description="Confidence score between 0.0 and 1.0 for this row's extraction",
    )
    raw_text: str = Field(default="", description="Raw handwritten text visible on this row")
    has_correction: bool = Field(
        default=False,
        description="Whether this entry has a visible correction, smudge, strike-through, or overwritten number",
    )
    grade: str | None = Field(
        default=None,
        description="Quality grade of crop if recorded (e.g. Alba, C5, M5, H1 for cinnamon, or leaf grade)",
    )


class ExtractedRow(CheckrollRow):
    """Checkroll row augmented with review flagging and human-in-the-loop audit fields."""

    needs_review: bool = Field(
        default=False,
        description="Whether this row requires human verification before saving",
    )
    review_reasons: list[str] = Field(
        default_factory=list,
        description="List of specific reasons why this row requires human review",
    )


class CheckrollExtraction(BaseModel):
    """Container for raw extracted checkroll rows from Gemini Vision."""

    rows: list[CheckrollRow] = Field(
        default_factory=list,
        description="List of extracted checkroll rows",
    )


class ExtractionResponse(BaseModel):
    """Validated API response containing checked rows and total flagged count."""

    rows: list[ExtractedRow] = Field(
        default_factory=list,
        description="List of extracted rows with audit and validation flags",
    )
    flagged_count: int = Field(
        ge=0,
        description="Count of rows that require human review",
    )


PROMPT_TEXT = """You are an expert document OCR engine specialized in handwritten Sri Lankan tea and cinnamon estate checkrolls.
The attached image is a handwritten checkroll page that may contain Sinhala (සිංහල), Tamil (தமிழ்), or English.

Instructions:
1. Extract every row representing a worker entry with:
   - worker_no: Worker ID / badge number as string
   - name: Worker name as written (Sinhala, Tamil, or English)
   - date: Date (YYYY-MM-DD) or day number indicated on the page/column
   - kg: Plucked leaf kilograms (දළු කිලෝ / கொழுந்து கிலோ) or peeled cinnamon weight as a number (float/int), or null if unreadable or not recorded.
   - present: Boolean true if present, false if marked absent.
   - confidence: Numeric score from 0.0 to 1.0 reflecting your legibility confidence.
   - raw_text: Exact raw text visible for this entry.
   - has_correction: Boolean true if the number or cell has any strike-through, crossed-out value, overwriting, alteration, or smudge. Any modified or corrected wage record must be flagged.
   - grade: Crop quality grade if indicated (e.g., Alba, C5, M5, H1, or tea grade), or null if not applicable.
2. CRITICAL RESPONSIBLE AI RULE:
   Do NOT guess unreadable or ambiguous cells. If a weight or number is obscured, smudged, or illegible, set kg to null and assign low confidence (e.g., < 0.50). If a number is crossed out and corrected (e.g., 15.5 -> 19.5), extract the final intended value but ALWAYS set has_correction to true.
"""


def compute_needs_review(
    confidence: float,
    kg: float | None,
    present: bool,
    has_correction: bool = False,
) -> tuple[bool, list[str]]:
    """Determine if a row requires human review according to Ceylon Sync audit rules:

    1. confidence < 0.85
    2. kg is outside 0.0 to 60.0 kg
    3. kg is null while worker is marked present
    4. has_correction is true (crossed-out, smudged, or overwritten number)
    """
    reasons: list[str] = []

    if has_correction:
        reasons.append("Handwritten correction detected (crossed out, overwritten, or smudged value)")

    if confidence < 0.85:
        reasons.append(f"Low AI confidence ({confidence:.2f} < 0.85)")

    if present and kg is None:
        reasons.append("Worker marked present but plucked kg is missing or unreadable")

    if kg is not None and (kg < 0.0 or kg > 60.0):
        reasons.append(f"Plucked weight ({kg} kg) outside normal daily range (0–60 kg)")

    return len(reasons) > 0, reasons


def flag_extraction_rows(rows: Sequence[CheckrollRow]) -> ExtractionResponse:
    """Evaluate and flag a collection of CheckrollRow items for human review."""
    extracted_rows: list[ExtractedRow] = []
    flagged_count = 0

    for r in rows:
        needs_review, reasons = compute_needs_review(
            confidence=r.confidence,
            kg=r.kg,
            present=r.present,
            has_correction=r.has_correction,
        )
        if needs_review:
            flagged_count += 1

        extracted_rows.append(
            ExtractedRow(
                worker_no=r.worker_no,
                name=r.name,
                date=r.date,
                kg=r.kg,
                present=r.present,
                confidence=r.confidence,
                raw_text=r.raw_text,
                has_correction=r.has_correction,
                grade=r.grade,
                needs_review=needs_review,
                review_reasons=reasons,
            )
        )

    return ExtractionResponse(rows=extracted_rows, flagged_count=flagged_count)


def get_image_mime_type(path_or_filename: str | Path) -> str:
    """Determine MIME type for an image file."""
    path = Path(path_or_filename)
    mime, _ = mimetypes.guess_type(path)
    if mime and mime.startswith("image/"):
        return mime
    suffix = path.suffix.lower()
    if suffix in [".jpg", ".jpeg"]:
        return "image/jpeg"
    if suffix == ".png":
        return "image/png"
    if suffix == ".webp":
        return "image/webp"
    if suffix in [".heic", ".heif"]:
        return "image/heic"
    return "image/jpeg"


def process_image_bytes(
    image_bytes: bytes,
    mime_type: str = "image/jpeg",
    client=None,
) -> CheckrollExtraction:
    """Send image bytes to Gemini Vision to extract structured checkroll data."""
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
        response_schema=CheckrollExtraction,
    )

    response = client.models.generate_content(
        model=VISION_MODEL,
        contents=[image_part, PROMPT_TEXT],
        config=config,
    )

    response_text = response.text
    if not response_text:
        raise ValueError("Empty response received from Gemini model.")

    return CheckrollExtraction.model_validate_json(response_text)


def process_image(image_path: Path, client=None) -> CheckrollExtraction:
    """Call Gemini Vision model to extract checkroll data from a file path."""
    if not image_path.is_file():
        raise FileNotFoundError(f"Image file not found: {image_path}")

    mime_type = get_image_mime_type(image_path)
    image_bytes = image_path.read_bytes()
    return process_image_bytes(image_bytes=image_bytes, mime_type=mime_type, client=client)
