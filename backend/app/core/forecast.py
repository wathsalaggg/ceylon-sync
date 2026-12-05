"""Simple, explainable forecasts. These are ESTIMATES and are always shown as ranges.

Method (deterministic, no AI):
  point = 50% x same month last year + 50% x average of the last 3 months
  range = point +/- the typical month-to-month change seen in the history (mean absolute % change)
Money stays in integer cents.
"""

from statistics import mean

from pydantic import BaseModel, Field


class SeriesForecast(BaseModel):
    metric: str
    month: str
    point: float
    low: float
    high: float
    method: str = "50% same month last year + 50% last-3-month average; range = typical monthly change"


class MonthForecast(BaseModel):
    month: str
    is_estimate: bool = True
    tea_kg: SeriesForecast
    cinnamon_kg: SeriesForecast
    income_cents: SeriesForecast
    costs_cents: SeriesForecast
    left_over_cents: SeriesForecast = Field(description="Income minus costs, with a combined range")


def next_month(month: str) -> str:
    year, mon = (int(x) for x in month.split("-"))
    return f"{year + (mon == 12)}-{(mon % 12) + 1:02d}"


def forecast_series(metric: str, months: list[str], values: list[float]) -> SeriesForecast:
    """Forecast the month after the last one in the history."""
    if len(values) < 3:
        raise ValueError("Need at least 3 months of history to forecast")
    target = next_month(months[-1])
    recent = mean(values[-3:])
    same_month = values[-12] if len(values) >= 12 else recent
    point = 0.5 * same_month + 0.5 * recent
    changes = [abs(b - a) / a for a, b in zip(values, values[1:]) if a]
    spread = mean(changes) if changes else 0.1
    return SeriesForecast(metric=metric, month=target, point=round(point, 1),
                          low=round(point * (1 - spread), 1), high=round(point * (1 + spread), 1))


def forecast_month(history: list[dict]) -> MonthForecast:
    """Forecast next month's harvest, income, costs and what is left over."""
    months = [h["month"] for h in history]

    def series(key: str) -> list[float]:
        return [float(h[key]) for h in history]

    income = [a + b for a, b in zip(series("tea_income_cents"), series("cinnamon_income_cents"))]
    costs = [a + b for a, b in zip(series("wage_bill_cents"), series("other_expenses_cents"))]
    f_income = forecast_series("income_cents", months, income)
    f_costs = forecast_series("costs_cents", months, costs)

    def cents(f: SeriesForecast) -> SeriesForecast:
        return f.model_copy(update={"point": float(round(f.point)), "low": float(round(f.low)), "high": float(round(f.high))})

    left = SeriesForecast(
        metric="left_over_cents", month=f_income.month,
        point=float(round(f_income.point - f_costs.point)),
        low=float(round(f_income.low - f_costs.high)),
        high=float(round(f_income.high - f_costs.low)),
        method="forecast income minus forecast costs; low = low income and high costs",
    )
    return MonthForecast(
        month=f_income.month,
        tea_kg=forecast_series("tea_kg", months, series("tea_kg")),
        cinnamon_kg=forecast_series("cinnamon_kg", months, series("cinnamon_kg")),
        income_cents=cents(f_income),
        costs_cents=cents(f_costs),
        left_over_cents=left,
    )
