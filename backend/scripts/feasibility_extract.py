"""Feasibility extraction script for handwritten Sri Lankan tea-estate checkrolls.

Extracts structured worker attendance and plucked leaf weights using Gemini Vision.
Outputs JSON and saves <image>.extract.json alongside each input image.

Usage (from backend/):
    python scripts/feasibility_extract.py <image_path> [<image_path> ...]
"""

import argparse
import sys
import time
from pathlib import Path

# Ensure backend root is on sys.path
_BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

from app.ai.client import get_client  # noqa: E402
from app.ai.extract import (  # noqa: E402
    CheckrollExtraction,
    CheckrollRow,
    PROMPT_TEXT,
    get_image_mime_type,
    process_image,
)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Extract structured checkroll rows from handwritten tea-estate images using Gemini Vision."
    )
    parser.add_argument(
        "images",
        nargs="+",
        help="Path(s) to checkroll image file(s)",
    )
    parser.add_argument(
        "--crop",
        choices=["tea", "cinnamon"],
        default="tea",
        help="Which crop's checkroll the pages are (default: tea)",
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
            extraction = process_image(img_path, client, crop=args.crop)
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
