"""Checkroll image extraction API endpoint."""

from typing import Literal

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.concurrency import run_in_threadpool

from app.ai.client import get_client
from app.ai.extract import (
    ExtractionResponse,
    flag_extraction_rows,
    get_image_mime_type,
    process_image_bytes,
)
from app.ai.name_check import apply_name_check, roster_for_crop

router = APIRouter(prefix="/api", tags=["extract"])

MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB limit
ALLOWED_MIME_PREFIX = "image/"
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}


def get_vision_client():
    """Dependency provider for Gemini client."""
    return get_client()


def get_name_roster(
    crop: Literal["tea", "cinnamon"] = Query("tea", description="Which crop's checkroll this is"),
) -> dict[str, str] | None:
    """Dependency provider for the worker roster (worker_no -> name) used by the name check."""
    return roster_for_crop(crop)


@router.post(
    "/extract",
    response_model=ExtractionResponse,
    summary="Extract checkroll rows from photo with human-review flagging",
)
async def extract_checkroll(
    file: UploadFile = File(..., description="Handwritten checkroll photo"),
    client=Depends(get_vision_client),
    crop: Literal["tea", "cinnamon"] = Query("tea", description="Which crop's checkroll this is"),
    roster: dict[str, str] | None = Depends(get_name_roster),
) -> ExtractionResponse:
    """Extract structured checkroll rows from an uploaded image.

    Validates:
      - File type (JPEG, PNG, WEBP, HEIC)
      - File size (maximum 10 MB, non-empty)

    Flags any row where:
      - AI confidence < 0.85
      - Plucked kg is outside 0.0 to 60.0 kg
      - Worker is marked present but kg is null
      - Name doesn't match the roster name for that worker number (Gemini embeddings),
        or the worker number is not on the roster. If the embedding call fails, the
        page is still returned and `name_check` is "skipped".
    """
    # 1. Validate file extension or MIME type
    filename = file.filename or ""
    content_type = file.content_type or ""

    is_image_content = content_type.lower().startswith(ALLOWED_MIME_PREFIX)
    has_image_ext = any(filename.lower().endswith(ext) for ext in ALLOWED_EXTENSIONS)

    if not (is_image_content or has_image_ext):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Only image files (JPEG, PNG, WEBP, HEIC) are accepted.",
        )

    # 2. Read and validate size
    try:
        content = await file.read(MAX_IMAGE_SIZE_BYTES + 1)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to read uploaded file: {exc}",
        ) from exc

    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if len(content) > MAX_IMAGE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"File size exceeds maximum allowed limit of {MAX_IMAGE_SIZE_BYTES // (1024 * 1024)} MB.",
        )

    # 3. Determine MIME type
    mime_type = content_type if is_image_content else get_image_mime_type(filename)

    # 4. Extract data using Gemini Vision
    try:
        raw_extraction = await run_in_threadpool(
            process_image_bytes,
            image_bytes=content,
            mime_type=mime_type,
            client=client,
            crop=crop,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini vision extraction failed: {exc}",
        ) from exc

    # 5. Apply human-in-the-loop review rules
    response = flag_extraction_rows(raw_extraction.rows, crop=crop)

    # 6. Check names against the roster (fails safe: never raises for embedding errors)
    return await run_in_threadpool(apply_name_check, response, roster, client)
