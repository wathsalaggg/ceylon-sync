"""API endpoints for factory payment slip extraction and harvest reconciliation."""

import json
from datetime import date

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field, NonNegativeInt, TypeAdapter, ValidationError

from app.ai.client import get_client
from app.ai.factory_extract import (
    SlipRowReview,
    extract_factory_slip_bytes,
    review_slip_item,
    review_slip_row,
)
from app.core.reconcile import DailyReconciliation, ReconciliationReport, reconcile_estate_and_factory
from app.data.loader import get_demo_estate_totals_by_date, load_demo_factory_slips

router = APIRouter(prefix="/api", tags=["factory"])

MAX_SLIP_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB limit
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}


class FactoryRecordInput(BaseModel):
    """One factory delivery record sent as JSON instead of a slip photo."""

    model_config = ConfigDict(extra="allow")

    date: date
    kg_accepted: float = Field(ge=0.0)
    rate_cents: NonNegativeInt | None = None
    confidence: float = Field(default=1.0, ge=0.0, le=1.0)
    has_correction: bool = False
    delivered_kg: float | None = None


_RECORDS = TypeAdapter(list[FactoryRecordInput])


def _parse_records(raw: object) -> list[dict]:
    """Validate factory records and return them as plain dicts with ISO date strings."""
    try:
        records = _RECORDS.validate_python(raw)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="records_json must be a list of {date: YYYY-MM-DD, kg_accepted: number >= 0} records.",
        ) from exc
    return [r.model_dump(mode="json", exclude_none=True) for r in records]


class FactoryCheckRecord(DailyReconciliation):
    """One reconciled day, plus whether the slip row behind it needs a person to check it."""

    needs_review: bool = Field(default=False, description="Slip row for this day needs checking")
    review_codes: list[str] = Field(default_factory=list, description="Reason codes for the UI")
    review_reasons: list[str] = Field(default_factory=list, description="Human-readable reasons")
    confidence: float | None = Field(default=None, description="AI confidence of the slip row")


class FactoryCheckReport(ReconciliationReport):
    """Reconciliation report that does not silently trust unconfirmed slip rows."""

    records: list[FactoryCheckRecord] = Field(default_factory=list)
    slip_reviews: list[SlipRowReview] = Field(
        default_factory=list,
        description="Every slip row that needs checking, including rows that could not be placed on a date",
    )
    needs_review_count: int = Field(ge=0, description="Number of slip rows a person must check")
    provisional: bool = Field(
        description="True while any slip row is unconfirmed: the loss total may change",
    )


def _attach_reviews(report: ReconciliationReport, reviews: list[SlipRowReview]) -> FactoryCheckReport:
    """Add review flags to a deterministic reconciliation report. The maths is untouched."""
    flagged = [r for r in reviews if r.needs_review]
    by_date: dict[str, list[SlipRowReview]] = {}
    for r in flagged:
        if r.date:
            by_date.setdefault(r.date.strip(), []).append(r)

    records: list[FactoryCheckRecord] = []
    for rec in report.records:
        day = by_date.get(rec.date, [])
        codes = [c for r in day for c in r.review_codes]
        reasons = [m for r in day for m in r.review_reasons]
        records.append(
            FactoryCheckRecord(
                **rec.model_dump(),
                needs_review=bool(day),
                review_codes=list(dict.fromkeys(codes)),
                review_reasons=list(dict.fromkeys(reasons)),
                confidence=min((r.confidence for r in day), default=None),
            )
        )

    data = report.model_dump(exclude={"records"})
    return FactoryCheckReport(
        **data,
        records=records,
        slip_reviews=flagged,
        needs_review_count=len(flagged),
        provisional=bool(flagged),
    )


def _review_record_dict(record: dict) -> SlipRowReview:
    """Review a slip record given as a dict (demo data or records_json)."""
    return review_slip_row(
        date=str(record.get("date")) if record.get("date") is not None else None,
        kg=record.get("kg_accepted"),
        confidence=float(record.get("confidence", 1.0)),
        has_correction=bool(record.get("has_correction", False)),
        delivered_kg=record.get("delivered_kg"),
    )


def get_factory_vision_client():
    """Dependency provider for Gemini client."""
    return get_client()


@router.get(
    "/demo/factory/check",
    response_model=FactoryCheckReport,
    summary="Get harvest-to-factory reconciliation audit for Ceylon Sync Demo Estate",
)
def get_demo_factory_check() -> FactoryCheckReport:
    """Return precomputed harvest-to-factory reconciliation for demo estate and factory slips."""
    try:
        estate_totals = get_demo_estate_totals_by_date()
        factory_data = load_demo_factory_slips()
        slips = factory_data.get("slips", [])

        report = reconcile_estate_and_factory(
            estate_totals_by_date=estate_totals,
            factory_records=slips,
            factory_name=factory_data.get("factory_name", "Demo Tea Factory"),
            month=factory_data.get("month", "2026-03"),
            default_rate_cents=18000,
            tolerance_kg=0.5,
        )
        return _attach_reviews(report, [_review_record_dict(s) for s in slips])
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate demo factory reconciliation: {exc}",
        ) from exc


@router.post(
    "/factory/check",
    response_model=FactoryCheckReport,
    summary="Reconcile estate harvest totals against uploaded factory slip photo or records",
)
async def check_factory_slip(
    file: UploadFile | None = File(default=None, description="Factory payment slip photo"),
    records_json: str | None = Form(default=None, description="JSON array of factory delivery records"),
    default_rate_cents: int = Form(default=18000, ge=1, description="Default rate in cents per kg"),
    tolerance_kg: float = Form(default=0.5, ge=0.0, description="Moisture loss / scale tolerance in kg"),
    client=Depends(get_factory_vision_client),
) -> FactoryCheckReport:
    """Reconcile harvest totals against tea factory acceptance data.

    Accepts:
      - `file`: An image file of a factory delivery/payment receipt for AI vision extraction.
      - `records_json`: Optional raw JSON array of slip records: `[{"date": "2026-03-02", "kg_accepted": 194.2}]`.
    """
    factory_records: list[dict] = []
    reviews: list[SlipRowReview] = []
    factory_name = "Tea Processing Factory"
    month = "2026-03"

    if file is not None and file.filename:
        filename = file.filename.lower()
        if not any(filename.endswith(ext) for ext in ALLOWED_EXTENSIONS):
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"Unsupported file type. Allowed extensions: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
            )

        image_bytes = await file.read(MAX_SLIP_SIZE_BYTES + 1)
        if not image_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded factory slip file is empty.",
            )

        if len(image_bytes) > MAX_SLIP_SIZE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="Uploaded file exceeds maximum allowed size of 10 MB.",
            )

        mime_type = file.content_type or "image/jpeg"

        try:
            extraction = await run_in_threadpool(
                extract_factory_slip_bytes,
                image_bytes=image_bytes,
                mime_type=mime_type,
                client=client,
            )
            factory_name = extraction.factory_name or factory_name
            for item in extraction.slips:
                review = review_slip_item(item)
                reviews.append(review)
                # Rows without a readable date or a usable weight cannot be placed on a
                # day; they stay in slip_reviews for a person to fix. Flagged rows that
                # do have numbers are kept, and the report is marked provisional.
                if "date_unreadable" in review.review_codes or item.kg is None or item.kg < 0:
                    continue
                item_rate_cents = (
                    int(round(item.rate * 100))
                    if item.rate is not None and item.rate > 0
                    else default_rate_cents
                )
                item_date = (item.date or "").strip()
                factory_records.append(
                    {
                        "date": item_date,
                        "kg_accepted": item.kg,
                        "rate_cents": item_rate_cents,
                    }
                )
                month = item_date[:7]
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Factory slip vision extraction failed: {exc}",
            ) from exc

    elif records_json:
        try:
            parsed = json.loads(records_json)
        except json.JSONDecodeError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="records_json is not valid JSON.",
            ) from exc
        if isinstance(parsed, dict) and "slips" in parsed:
            factory_name = str(parsed.get("factory_name") or factory_name)
            month = str(parsed.get("month") or month)
            parsed = parsed["slips"]
        factory_records = _parse_records(parsed)
        reviews = [_review_record_dict(r) for r in factory_records]
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either a factory slip image file or records_json must be provided.",
        )

    estate_totals = get_demo_estate_totals_by_date()

    report = reconcile_estate_and_factory(
        estate_totals_by_date=estate_totals,
        factory_records=factory_records,
        default_rate_cents=default_rate_cents,
        factory_name=factory_name,
        month=month,
        tolerance_kg=tolerance_kg,
    )
    return _attach_reviews(report, reviews)
