"""Simple, explainable forecasts. These are ESTIMATES and are always shown as ranges.

Method (deterministic, no AI):
  point = 50% x same month last year + 50% x average of the last 3 months
  range = point +/- the typical month-to-month change seen in the history (mean absolute % change)
Money is worked out with Decimal and returned as whole integer cents.
"""

from decimal import ROUND_HALF_UP, Decimal

from pydantic import BaseModel, Field

_METHOD = "50% same month last year + 50% last-3-month average; range = typical monthly change"


class SeriesForecast(BaseModel):
    """A forecast of a quantity such as kilograms (1 decimal place)."""

    metric: str
    month: str
    point: float
    low: float
    high: float
    method: str = _METHOD


class MoneyForecast(BaseModel):
    """A forecast of a money amount, in whole integer cents."""

    metric: str
    month: str
    point: int
    low: int
    high: int
    method: str = _METHOD


class MonthForecast(BaseModel):
    month: str
    is_estimate: bool = True
    tea_kg: SeriesForecast
    cinnamon_kg: SeriesForecast
    income_cents: MoneyForecast
    costs_cents: MoneyForecast
    left_over_cents: MoneyForecast = Field(description="Income minus costs, with a combined range")


def next_month(month: str) -> str:
    year, mon = (int(x) for x in month.split("-"))
    return f"{year + (mon == 12)}-{(mon % 12) + 1:02d}"


def _forecast(months: list[str], values: list[Decimal]) -> tuple[str, Decimal, Decimal, Decimal]:
    """Return (target month, point, low, high) for the month after the history, in exact decimals."""
    if len(values) < 3:
        raise ValueError("Need at least 3 months of history to forecast")
    recent = sum(values[-3:]) / 3
    same_month = values[-12] if len(values) >= 12 else recent
    point = (same_month + recent) / 2
    changes = [abs(b - a) / a for a, b in zip(values, values[1:]) if a]
    spread = sum(changes) / len(changes) if changes else Decimal("0.1")
    return next_month(months[-1]), point, point * (1 - spread), point * (1 + spread)


def _round(value: Decimal, places: str) -> Decimal:
    return value.quantize(Decimal(places), rounding=ROUND_HALF_UP)


def forecast_series(metric: str, months: list[str], values: list[float]) -> SeriesForecast:
    """Forecast a quantity (e.g. kg) for the month after the last one in the history."""
    target, point, low, high = _forecast(months, [Decimal(str(v)) for v in values])
    return SeriesForecast(metric=metric, month=target, point=float(_round(point, "0.1")),
                          low=float(_round(low, "0.1")), high=float(_round(high, "0.1")))


def forecast_money(metric: str, months: list[str], values_cents: list[int]) -> MoneyForecast:
    """Forecast a money amount in integer cents for the month after the history."""
    target, point, low, high = _forecast(months, [Decimal(v) for v in values_cents])
    return MoneyForecast(metric=metric, month=target, point=int(_round(point, "1")),
                         low=int(_round(low, "1")), high=int(_round(high, "1")))


def forecast_month(history: list[dict]) -> MonthForecast:
    """Forecast next month's harvest, income, costs and what is left over."""
    months = [h["month"] for h in history]

    def cents(key: str) -> list[int]:
        return [int(h[key]) for h in history]

    income = [a + b for a, b in zip(cents("tea_income_cents"), cents("cinnamon_income_cents"))]
    costs = [a + b for a, b in zip(cents("wage_bill_cents"), cents("other_expenses_cents"))]
    f_income = forecast_money("income_cents", months, income)
    f_costs = forecast_money("costs_cents", months, costs)
    left = MoneyForecast(
        metric="left_over_cents", month=f_income.month,
        point=f_income.point - f_costs.point,
        low=f_income.low - f_costs.high,
        high=f_income.high - f_costs.low,
        method="forecast income minus forecast costs; low = low income and high costs",
    )
    return MonthForecast(
        month=f_income.month,
        tea_kg=forecast_series("tea_kg", months, [float(h["tea_kg"]) for h in history]),
        cinnamon_kg=forecast_series("cinnamon_kg", months, [float(h["cinnamon_kg"]) for h in history]),
        income_cents=f_income,
        costs_cents=f_costs,
        left_over_cents=left,
    )
