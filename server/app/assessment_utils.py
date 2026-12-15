import json
import re
from typing import Any
from sqlalchemy.orm import Session
from .models import Assessment

_METRIC_ALIASES: dict[str, str] = {
    "total body weight": "body weight",
    "current weight": "body weight",
    "weight": "body weight",
    "body weight": "body weight",
    "standing height": "height",
    "height": "height",
    "sleep quality": "sleep & recovery",
    "sleep & recovery": "sleep & recovery",
    "soreness / pain": "soreness / pain",
    "injury / pain status": "soreness / pain",
    "primary goal": "fitness goal",
    "primary fitness goal": "fitness goal",
    "fitness goal": "fitness goal",
}


def _canonical_metric_key(name: str) -> str:
    cleaned = re.sub(r"\s+", " ", (name or "").strip().lower())
    return _METRIC_ALIASES.get(cleaned, cleaned)


def _parse_numeric(raw: Any) -> float | None:
    if raw is None:
        return None
    text = str(raw).strip().replace(",", "")
    if not text:
        return None
    match = re.match(r"^[+-]?\d+(?:\.\d+)?", text)
    if not match:
        return None
    try:
        return float(match.group(0))
    except ValueError:
        return None


def _format_delta(diff: float, unit: str) -> str:
    if abs(diff) < 1e-9:
        return "No change"
    sign = "+" if diff > 0 else "-"
    abs_val = abs(diff)
    if abs(abs_val - round(abs_val)) < 1e-6:
        num_str = str(int(round(abs_val)))
    else:
        num_str = f"{abs_val:.1f}".rstrip("0").rstrip(".")
    clean_unit = (unit or "").strip()
    if clean_unit in ("", "Recorded", "Status", "Goal", "Level", "Quality", "Rating", "Schedule", "Verified"):
        return f"{sign}{num_str}"
    return f"{sign}{num_str} {clean_unit}"


def enrich_metrics_with_benchmarks(
    db: Session,
    client_id: str,
    metrics: list[dict[str, Any]],
    exclude_assessment_id: str | None = None,
) -> list[dict[str, Any]]:
    """Compare incoming assessment metrics against the client's most recent prior measurements."""
    if not client_id or not metrics:
        return metrics

    query = (
        db.query(Assessment)
        .filter(Assessment.client_id == client_id)
        .order_by(Assessment.created_at.desc(), Assessment.date.desc())
    )
    if exclude_assessment_id:
        query = query.filter(Assessment.id != exclude_assessment_id)

    prior_rows = query.all()
    latest_by_key: dict[str, dict[str, Any]] = {}
    for row in prior_rows:
        try:
            row_metrics = json.loads(row.metrics_json or "[]")
        except Exception:
            row_metrics = []
        for pm in row_metrics:
            key = _canonical_metric_key(pm.get("name", ""))
            if key and key not in latest_by_key and pm.get("value") not in (None, ""):
                latest_by_key[key] = pm

    enriched: list[dict[str, Any]] = []
    for m in metrics:
        item = dict(m)
        if item.get("previousValue") and item.get("change"):
            enriched.append(item)
            continue

        key = _canonical_metric_key(item.get("name", ""))
        prev = latest_by_key.get(key)
        if prev:
            prev_val = str(prev.get("value", "")).strip()
            curr_val = str(item.get("value", "")).strip()
            if prev_val:
                item["previousValue"] = prev_val
                curr_num = _parse_numeric(curr_val)
                prev_num = _parse_numeric(prev_val)
                if curr_num is not None and prev_num is not None:
                    item["change"] = _format_delta(curr_num - prev_num, item.get("unit", ""))
                elif curr_val.lower() == prev_val.lower():
                    item["change"] = "No change"
                else:
                    item["change"] = "Updated"
        enriched.append(item)

    return enriched
