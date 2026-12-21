"""
ML Model Integration Service (Scikit-learn / Joblib).

ANTIGRAVITY INTEGRATION GUIDE:
This module intentionally isolates all Scikit-learn model loading, feature
preprocessing, evaluation metric loading, and inference from Flask routing.

To integrate trained models later:
1. Save trained Scikit-learn pipelines/estimators via `joblib.dump(...)` into:
   - `backend/models/linear_regression_g3.joblib`
   - `backend/models/random_forest_g3.joblib`
   (Optionally include `backend/models/metrics_summary.json` generated during
   evaluation with MAE, RMSE, R2, and feature importance arrays.)
2. Implement `_load_artifact()` and `predict_student_grade()` below so they
   align with your exact preprocessing pipeline (`ColumnTransformer` / `Pipeline`).
3. Never return fabricated or random predictions if artifacts are missing.
"""

from __future__ import annotations

import json
import os
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional


BASE_DIR = Path(__file__).resolve().parent.parent


def get_models_dir() -> Path:
    return BASE_DIR / os.getenv("MODELS_DIR", "models")


def get_metrics_summary_path() -> Path:
    return get_models_dir() / "metrics_summary.json"


@dataclass(frozen=True)
class ModelSpec:
    id: str
    name: str
    family: str
    artifact_filename: str


MODEL_SPECS: List[ModelSpec] = [
    ModelSpec(
        id="linear_regression",
        name="Linear Regression",
        family="Linear Model (Ordinary Least Squares)",
        artifact_filename="linear_regression_g3.joblib",
    ),
    ModelSpec(
        id="random_forest",
        name="Random Forest Regressor",
        family="Ensemble Tree Regressor",
        artifact_filename="random_forest_g3.joblib",
    ),
]


# In-memory request telemetry (real session counters, never fabricated).
_prediction_stats: Dict[str, Any] = {
    "total_requests": 0,
    "successful_predictions": 0,
    "unavailable_responses": 0,
    "last_request_at": None,
}

# Cache for loaded Joblib model objects and their file modification times (mtime).
_loaded_models: Dict[str, Any] = {}
_loaded_model_mtimes: Dict[str, float] = {}


class ModelNotTrainedError(RuntimeError):
    """Raised when a prediction is requested before a trained model artifact exists."""


def _artifact_path(spec: ModelSpec) -> Path:
    return get_models_dir() / spec.artifact_filename


def _is_artifact_present(spec: ModelSpec) -> bool:
    path = _artifact_path(spec)
    return path.is_file() and path.stat().st_size > 0


def load_trained_models() -> Dict[str, Any]:
    """
    Attempt to load serialized Scikit-learn / Joblib models from `backend/models/`.

    Uses file modification time (mtime) to automatically reload an artifact if it has
    been retrained and overwritten on disk while the Flask server is running.
    Returns a mapping of `model_id -> loaded_estimator` for any existing valid artifacts.
    If `joblib` is not yet installed or no `.joblib` files exist, returns `{}`.
    """
    try:
        import joblib  # type: ignore
    except ImportError:
        return {}

    for spec in MODEL_SPECS:
        path = _artifact_path(spec)
        if path.is_file() and path.stat().st_size > 0:
            mtime = path.stat().st_mtime
            if spec.id not in _loaded_models or _loaded_model_mtimes.get(spec.id) != mtime:
                _loaded_models[spec.id] = joblib.load(path)
                _loaded_model_mtimes[spec.id] = mtime
        else:
            _loaded_models.pop(spec.id, None)
            _loaded_model_mtimes.pop(spec.id, None)

    return _loaded_models


def is_any_model_ready() -> bool:
    return any(_is_artifact_present(spec) for spec in MODEL_SPECS)


def get_model_status_payload() -> Dict[str, Any]:
    available_models = []
    for spec in MODEL_SPECS:
        path = _artifact_path(spec)
        present = _is_artifact_present(spec)
        last_trained_at: Optional[str] = None
        if present:
            mtime = datetime.fromtimestamp(path.stat().st_mtime, tz=timezone.utc)
            last_trained_at = mtime.isoformat()

        available_models.append(
            {
                "id": spec.id,
                "name": spec.name,
                "family": spec.family,
                "artifact_filename": spec.artifact_filename,
                "artifact_present": present,
                "trained": present,
                "status": "trained" if present else "awaiting_training",
                "last_trained_at": last_trained_at,
            }
        )

    ml_ready = any(item["trained"] for item in available_models)
    return {
        "status": "ready" if ml_ready else "awaiting_training",
        "ml_ready": ml_ready,
        "models_directory": "backend/models",
        "available_models": available_models,
        "prediction_stats": dict(_prediction_stats),
    }


def _load_saved_metrics_summary() -> Dict[str, Any]:
    """
    Load real evaluation metrics saved during Scikit-learn training/evaluation.
    Expected file: `backend/models/metrics_summary.json`
    """
    metrics_path = get_metrics_summary_path()
    if not metrics_path.is_file():
        return {}
    try:
        with metrics_path.open("r", encoding="utf-8") as fh:
            data = json.load(fh)
        return data if isinstance(data, dict) else {}
    except (OSError, json.JSONDecodeError):
        return {}


def get_model_metrics_payload() -> Dict[str, Any]:
    saved_summary = _load_saved_metrics_summary()
    saved_models = saved_summary.get("models", {}) if isinstance(saved_summary.get("models"), dict) else {}

    models_payload = []
    for spec in MODEL_SPECS:
        present = _is_artifact_present(spec)
        saved_entry = saved_models.get(spec.id, {}) if isinstance(saved_models.get(spec.id), dict) else {}
        saved_metrics = saved_entry.get("metrics", {}) if isinstance(saved_entry.get("metrics"), dict) else {}

        models_payload.append(
            {
                "id": spec.id,
                "name": spec.name,
                "family": spec.family,
                "status": "trained" if present else "awaiting_training",
                "metrics": {
                    "mae": saved_metrics.get("mae") if present else None,
                    "rmse": saved_metrics.get("rmse") if present else None,
                    "r2": saved_metrics.get("r2") if present else None,
                },
                "feature_importance": saved_entry.get("feature_importance") if present else None,
            }
        )

    ml_ready = any(m["status"] == "trained" for m in models_payload)
    return {
        "status": "ready" if ml_ready else "awaiting_training",
        "ml_ready": ml_ready,
        "target_variable": "G3",
        "target_scale": "0-20",
        "evaluation_split": saved_summary.get(
            "evaluation_split",
            "Planned 80/20 Train-Test Split with 5-Fold Cross-Validation",
        ),
        "models": models_payload,
        "planned_feature_slots": [
            "G2",
            "G1",
            "failures",
            "absences",
            "studytime",
            "age",
            "Medu",
            "Fedu",
            "higher",
            "goout",
        ],
    }


def preprocess_student_features(validated_input: Dict[str, Any]) -> Any:
    """
    Convert validated JSON input dictionary into a single-row Pandas DataFrame
    matching the 21 UCI Student Performance feature columns expected by the trained
    Scikit-learn Pipelines saved by `backend/train_models.py`.
    """
    import pandas as pd  # type: ignore

    feature_columns = [
        "age",
        "Medu",
        "Fedu",
        "traveltime",
        "studytime",
        "failures",
        "schoolsup",
        "famsup",
        "paid",
        "activities",
        "higher",
        "internet",
        "romantic",
        "freetime",
        "goout",
        "Dalc",
        "Walc",
        "health",
        "absences",
        "G1",
        "G2",
    ]
    row = {col: validated_input[col] for col in feature_columns}
    return pd.DataFrame([row])


def classify_performance(grade: float) -> str:
    """Map numeric grade (0-20 Portuguese grading scale) to academic performance category."""
    if grade >= 16.0:
        return "Excellent"
    if grade >= 14.0:
        return "Good"
    if grade >= 10.0:
        return "Satisfactory"
    return "At Risk"


def record_prediction_attempt(success: bool) -> None:
    _prediction_stats["total_requests"] += 1
    if success:
        _prediction_stats["successful_predictions"] += 1
    else:
        _prediction_stats["unavailable_responses"] += 1
    _prediction_stats["last_request_at"] = datetime.now(timezone.utc).isoformat()


def predict_student_grade(validated_input: Dict[str, Any], model_choice: str = "random_forest") -> Dict[str, Any]:
    """
    Run genuine Scikit-learn inference using a trained `.joblib` pipeline.

    Raises ModelNotTrainedError when no trained model artifact is available.
    """
    spec = next((m for m in MODEL_SPECS if m.id == model_choice), MODEL_SPECS[1])

    if not _is_artifact_present(spec):
        record_prediction_attempt(success=False)
        raise ModelNotTrainedError(
            f"Prediction is currently unavailable because '{spec.artifact_filename}' "
            f"has not been trained and saved in backend/models/."
        )

    models = load_trained_models()
    estimator = models.get(spec.id)
    if estimator is None:
        record_prediction_attempt(success=False)
        raise ModelNotTrainedError(
            f"Model artifact '{spec.artifact_filename}' could not be loaded. "
            "Ensure joblib, pandas, and scikit-learn are installed."
        )

    features_df = preprocess_student_features(validated_input)
    raw_prediction = float(estimator.predict(features_df)[0])
    clamped_grade = round(max(0.0, min(20.0, raw_prediction)), 2)

    record_prediction_attempt(success=True)
    return {
        "status": "success",
        "model_used": spec.id,
        "model_name": spec.name,
        "predicted_grade": clamped_grade,
        "scale_max": 20,
        "performance_category": classify_performance(clamped_grade),
        "validated_input": validated_input,
    }
