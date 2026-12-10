"""Saved Gemini readings of the team's three handwritten test pages.

The gallery in Snap & Review reads these pages live. If the free Gemini quota is busy, it shows
the saved reading instead, clearly labelled as saved, so a visitor can still see what the reader
does. The saved files are the real outputs of the 10 Dec live evaluation (backend/eval/results).
"""

import json
from pathlib import Path

from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api", tags=["samples"])

RESULTS = Path(__file__).resolve().parents[2] / "eval" / "results"
SAMPLES = {"tea_page1": "tea", "tea_page2": "tea", "cinnamon_page1": "cinnamon"}


@router.get("/samples/{name}/saved", summary="Saved Gemini reading of a sample checkroll page")
def saved_reading(name: str) -> dict:
    if name not in SAMPLES:
        raise HTTPException(status_code=404, detail="Unknown sample page.")
    path = RESULTS / f"{name}.gemini-3.6-flash.json"
    if not path.is_file():
        raise HTTPException(status_code=404, detail="No saved reading for this page.")
    data = json.loads(path.read_text(encoding="utf-8"))
    data.pop("_eval", None)
    data["crop"] = SAMPLES[name]
    data["saved"] = True
    data["saved_model"] = "gemini-3.6-flash"
    data["saved_on"] = "2026-12-10"
    return data
