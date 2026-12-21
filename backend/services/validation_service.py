"""
Input Validation Service for Student Performance Prediction Requests.

Enforces UCI Student Performance dataset types and bounds before passing
data into the ML inference layer.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional, Tuple


NUMERIC_BOUNDS: Dict[str, Tuple[int, int, str]] = {
    "age": (15, 22, "Age must be between 15 and 22."),
    "Medu": (0, 4, "Mother's education (Medu) must be between 0 and 4."),
    "Fedu": (0, 4, "Father's education (Fedu) must be between 0 and 4."),
    "traveltime": (1, 4, "Travel time must be between 1 and 4."),
    "studytime": (1, 4, "Study time must be between 1 and 4."),
    "failures": (0, 4, "Past class failures must be between 0 and 4."),
    "freetime": (1, 5, "Free time must be between 1 and 5."),
    "goout": (1, 5, "Going out frequency must be between 1 and 5."),
    "Dalc": (1, 5, "Workday alcohol consumption must be between 1 and 5."),
    "Walc": (1, 5, "Weekend alcohol consumption must be between 1 and 5."),
    "health": (1, 5, "Health status must be between 1 and 5."),
    "absences": (0, 93, "Absences must be between 0 and 93."),
    "G1": (0, 20, "First period grade (G1) must be between 0 and 20."),
    "G2": (0, 20, "Second period grade (G2) must be between 0 and 20."),
}

BINARY_FIELDS: List[str] = [
    "schoolsup",
    "famsup",
    "paid",
    "activities",
    "higher",
    "internet",
    "romantic",
]

ALLOWED_MODELS = {"linear_regression", "random_forest"}


def validate_prediction_payload(payload: Any) -> Tuple[Optional[Dict[str, Any]], str, Dict[str, str]]:
    """
    Validate and normalize student prediction payload.

    Returns: (validated_dict_or_none, model_choice, field_errors_dict)
    """
    if not isinstance(payload, dict):
        return None, "random_forest", {"_root": "Request body must be a JSON object."}

    errors: Dict[str, str] = {}
    validated: Dict[str, Any] = {}

    for field, (min_val, max_val, msg) in NUMERIC_BOUNDS.items():
        raw = payload.get(field)
        if raw is None or raw == "":
            errors[field] = f"{field} is required."
            continue
        try:
            num = float(raw) if field in ("G1", "G2") else int(raw)
        except (TypeError, ValueError):
            errors[field] = f"{field} must be a valid number."
            continue
        if num < min_val or num > max_val:
            errors[field] = msg
            continue
        validated[field] = num

    for field in BINARY_FIELDS:
        raw = payload.get(field)
        if raw not in ("yes", "no"):
            errors[field] = f"{field} must be 'yes' or 'no'."
        else:
            validated[field] = raw

    model_choice = str(payload.get("model_choice", "random_forest"))
    if model_choice not in ALLOWED_MODELS:
        errors["model_choice"] = "model_choice must be 'linear_regression' or 'random_forest'."

    if errors:
        return None, model_choice, errors

    return validated, model_choice, {}
