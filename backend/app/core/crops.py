"""Crop profiles: what Ceylon Sync knows about each crop it supports.

Ceylon tea and Ceylon cinnamon are Sri Lanka's two signature crops. Each field block
or land plot grows one crop, and each crop has its own unit, grades and pay models.
"""

from typing import Literal

from pydantic import BaseModel, Field

Crop = Literal["tea", "cinnamon"]


class CropProfile(BaseModel):
    """Static description of a supported crop."""

    crop: Crop
    unit: str = Field(description="What is weighed each day")
    grades: list[str] = Field(default_factory=list, description="Grades recorded on the checkroll")
    pay_models: list[str] = Field(description="Supported deterministic pay models")
    daily_kg_max: float = Field(description="Above this daily kg a row is flagged as suspicious")


CROP_PROFILES: dict[str, CropProfile] = {
    "tea": CropProfile(
        crop="tea",
        unit="green leaf (kg)",
        grades=[],
        pay_models=["daily_rate_plus_over_kilo"],
        daily_kg_max=60.0,
    ),
    "cinnamon": CropProfile(
        crop="cinnamon",
        unit="dried cinnamon quills and pieces (kg)",
        grades=["Alba", "C5", "C4", "M5", "M4", "H1", "H2", "Quillings", "Featherings", "Chips"],
        pay_models=["piece_rate", "share"],
        daily_kg_max=8.0,
    ),
}


class Plot(BaseModel):
    """A field block (tea) or land plot (cinnamon) that grows exactly one crop."""

    plot_id: str
    name: str
    crop: Crop


DEMO_PLOTS: list[Plot] = [
    Plot(plot_id="A", name="Block A", crop="tea"),
    Plot(plot_id="B", name="Block B", crop="tea"),
    Plot(plot_id="C", name="Block C", crop="tea"),
    Plot(plot_id="LAND-1", name="Cinnamon land 1", crop="cinnamon"),
]


def get_crop_profile(crop: str) -> CropProfile:
    """Return the profile for a crop, or raise ValueError for an unknown crop."""
    try:
        return CROP_PROFILES[crop]
    except KeyError as exc:
        raise ValueError(f"Unknown crop '{crop}'. Supported: {', '.join(CROP_PROFILES)}") from exc
