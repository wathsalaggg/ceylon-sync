"""Feasibility extraction script for handwritten Sri Lankan tea-estate checkrolls.

Extracts structured worker attendance and plucked leaf weights using Gemini Vision.
Outputs JSON and saves <image>.extract.json alongside each input image.

Usage (from backend/):
    python scripts/feasibility_extract.py <image_path> [<image_path> ...]
"""

import argparse
import mimetypes
import sys
import time
from pathlib import Path
from pydantic import BaseModel, Field

# Ensure backend root is on sys.path
_BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

from google.genai import types  # noqa: E402
from app.ai.client import get_client  # noqa: E402
from app.ai.models import VISION_MODEL  # noqa: E402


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
    raw_text: str = Field(description="Raw handwritten text visible on this row")


class CheckrollExtraction(BaseModel):
    """Container for all extracted checkroll rows."""

    rows: list[CheckrollRow] = Field(
        default_factory=list,
        description="List of extracted checkroll rows",
    )


PROMPT_TEXT = """You are an expert document OCR engine specialized in handwritten Sri Lankan tea estate checkrolls.
The attached image is a handwritten checkroll page that may contain Sinhala (සිංහල), Tamil (தமிழ்), or English.

Instructions:
1. Extract every row representing a worker entry with:
   - worker_no: Worker ID / badge number as string
   - name: Worker name as written (Sinhala, Tamil, or English)
   - date: Date (YYYY-MM-DD) or day number indicated on the page/column
   - kg: Plucked green leaf kilograms (දළු කිලෝ / கொழுந்து கிலோ) as a number (float/int), or null if unreadable or not recorded.
   - present: Boolean true if present, false if marked absent.
   - confidence: Numeric score from 0.0 to 1.0 reflecting your legibility confidence.
   - raw_text: Exact raw text visible for this entry.
2. CRITICAL RESPONSIBLE AI RULE:
   Do NOT guess unreadable or ambiguous cells. If a weight or number is obscured, smudged, or illegible, set kg to null and assign low confidence (e.g., < 0.50).
"""


def get_image_mime_type(path: Path) -> str:
    """Determine MIME type for the image."""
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


def process_image(image_path: Path, client) -> CheckrollExtraction:
    """Call Gemini Vision model to extract checkroll data."""
    if not image_path.is_file():
        raise FileNotFoundError(f"Image file not found: {image_path}")

    mime_type = get_image_mime_type(image_path)
    image_bytes = image_path.read_bytes()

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


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Extract structured checkroll rows from handwritten tea-estate images using Gemini Vision."
    )
    parser.add_argument(
        "images",
        nargs="+",
        help="Path(s) to checkroll image file(s)",
    )
    args = parser.parse_args()

    # Initialize client with graceful error handling
    try:
        client = get_client()
    except Exception as exc:
        sys.stderr.write(f"\n[ERROR] Google Cloud / Vertex AI configuration error:\n{exc}\n")
        sys.stderr.write("Please run: gcloud auth application-default login\n\n")
        sys.exit(1)

    for img_str in args.images:
        img_path = Path(img_str)
        print(f"\n=======================================================")
        print(f"Processing: {img_path}")
        print(f"=======================================================")

        if not img_path.is_file():
            sys.stderr.write(f"[ERROR] File does not exist: {img_path}\n")
            continue

        start_time = time.perf_counter()
        try:
            extraction = process_image(img_path, client)
        except Exception as exc:
            sys.stderr.write(f"[ERROR] Failed to extract {img_path}: {exc}\n")
            sys.stderr.write("If this is an authentication issue, run: gcloud auth application-default login\n\n")
            continue

        elapsed = time.perf_counter() - start_time

        # Print pretty JSON
        pretty_json = extraction.model_dump_json(indent=2)
        print(pretty_json)

        # Compute summary metrics
        total_rows = len(extraction.rows)
        low_confidence_rows = [r for r in extraction.rows if r.confidence < 0.85]
        suspicious_kg_rows = [
            r for r in extraction.rows if r.kg is not None and (r.kg < 0.0 or r.kg > 60.0)
        ]

        print(f"\n--- Extraction Summary for {img_path.name} ---")
        print(f"Total rows extracted:         {total_rows}")
        print(f"Rows with confidence < 0.85:  {len(low_confidence_rows)}")
        print(f"Rows with kg outside 0-60 kg: {len(suspicious_kg_rows)} (suspicious)")
        print(f"Time taken:                   {elapsed:.2f}s")
        print("---------------------------------------------------\n")

        # Save output next to image as <image>.extract.json
        output_path = img_path.parent / f"{img_path.name}.extract.json"
        output_path.write_text(pretty_json, encoding="utf-8")
        print(f"Saved extraction JSON to: {output_path}")


if __name__ == "__main__":
    main()
