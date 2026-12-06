"""Generate a one-page valuation PDF from a prediction payload."""
from datetime import datetime
from typing import Any, Dict, List

from fpdf import FPDF


def _money(value) -> str:
    try:
        return f"PKR {float(value):,.0f}"
    except (TypeError, ValueError):
        return "n/a"


def _line(value) -> str:
    text = "" if value is None else str(value)
    return text.encode("latin-1", "replace").decode("latin-1")


def build_valuation_pdf(payload: Dict[str, Any]) -> bytes:
    vehicle = payload.get("vehicle") or payload.get("input") or {}
    prediction = payload.get("predicted_price")
    low = payload.get("price_low")
    high = payload.get("price_high")
    market = payload.get("market") or {}
    similar: List[Dict[str, Any]] = payload.get("similar") or []
    report_id = payload.get("report_id") or datetime.utcnow().strftime("AW%Y%m%d%H%M%S")

    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=16)
    pdf.add_page()
    pdf.set_fill_color(23, 107, 85)
    pdf.rect(0, 0, 210, 28, "F")
    pdf.set_text_color(255, 255, 255)
    pdf.set_font("Helvetica", "B", 16)
    pdf.set_xy(12, 8)
    pdf.cell(0, 8, "AutoWise AI", ln=1)
    pdf.set_font("Helvetica", "", 10)
    pdf.set_x(12)
    pdf.cell(0, 6, "Vehicle valuation report")

    pdf.set_text_color(23, 43, 39)
    pdf.set_xy(12, 36)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 6, _line(f"Report {report_id}"), ln=1)
    pdf.set_x(12)
    pdf.cell(0, 6, _line(f"Generated {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}"), ln=1)

    pdf.ln(4)
    pdf.set_font("Helvetica", "B", 13)
    title = " ".join(str(vehicle.get(key) or "") for key in ("make", "model", "year")).strip()
    pdf.set_x(12)
    pdf.cell(0, 8, _line(title or "Vehicle"), ln=1)

    pdf.set_font("Helvetica", "B", 18)
    pdf.set_text_color(23, 107, 85)
    pdf.set_x(12)
    pdf.cell(0, 10, _line(_money(prediction)), ln=1)
    pdf.set_text_color(23, 43, 39)
    pdf.set_font("Helvetica", "", 10)
    if low is not None and high is not None:
        pdf.set_x(12)
        pdf.multi_cell(
            0,
            5,
            _line(
                f"Error band {_money(low)} to {_money(high)}. "
                "The band is the prediction plus or minus the model's held-out mean absolute error. "
                "It is not a confidence interval and not a guaranteed sale price."
            ),
        )

    pdf.ln(2)
    pdf.set_font("Helvetica", "B", 12)
    pdf.set_x(12)
    pdf.cell(0, 8, "Vehicle", ln=1)
    pdf.set_font("Helvetica", "", 10)
    fields = [
        ("Manufacturer", vehicle.get("make")),
        ("Model", vehicle.get("model")),
        ("Year", vehicle.get("year")),
        ("Engine", f"{vehicle.get('engine')} cc" if vehicle.get("engine") else None),
        ("Mileage", f"{int(vehicle.get('mileage')):,} km" if vehicle.get("mileage") else None),
        ("City", vehicle.get("city")),
        ("Transmission", vehicle.get("transmission")),
        ("Fuel", vehicle.get("fuel")),
        ("Body", vehicle.get("body")),
        ("Registered", vehicle.get("registered")),
    ]
    for label, value in fields:
        if value in (None, ""):
            continue
        pdf.set_x(12)
        pdf.cell(42, 6, _line(label))
        pdf.cell(0, 6, _line(value), ln=1)

    if market:
        pdf.ln(2)
        pdf.set_font("Helvetica", "B", 12)
        pdf.set_x(12)
        pdf.cell(0, 8, "Listings for this model", ln=1)
        pdf.set_font("Helvetica", "", 10)
        pdf.set_x(12)
        pdf.multi_cell(
            0,
            5,
            _line(
                f"{int(market.get('count', 0)):,} analysis-set listings. "
                f"Median {_money(market.get('median_price'))}. "
                f"Mean {_money(market.get('avg_price'))}. "
                f"Middle half {_money(market.get('p25'))} to {_money(market.get('p75'))}."
            ),
        )

    if similar:
        pdf.ln(1)
        pdf.set_font("Helvetica", "B", 12)
        pdf.set_x(12)
        pdf.cell(0, 8, "Nearby listings in the dataset", ln=1)
        pdf.set_font("Helvetica", "", 9)
        for item in similar[:4]:
            pdf.set_x(12)
            pdf.cell(
                0,
                5,
                _line(
                    f"{item.get('year')} {item.get('make')} {item.get('model')} · "
                    f"{item.get('city')} · {int(item.get('mileage') or 0):,} km · {_money(item.get('price'))}"
                ),
                ln=1,
            )

    pdf.ln(4)
    pdf.set_font("Helvetica", "", 8)
    pdf.set_text_color(90, 100, 96)
    pdf.set_x(12)
    pdf.multi_cell(
        0,
        4,
        "This report estimates a listing price from PakWheels-derived historical listings. "
        "It is not an inspection, a live market quote, or financial advice. "
        "Condition, ownership, and negotiation are not in the dataset. "
        "Cross-sectional year differences are not the tracked depreciation of one car.",
    )
    return bytes(pdf.output())
