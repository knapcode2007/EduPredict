"""
EduPredict ML - Model Training & Evaluation Script.

Trains genuine Scikit-learn regression models on the official UCI Student Performance
Mathematics dataset (backend/data/student-mat.csv, 395 rows, semicolon-delimited) to
predict final examination grades (G3 on a 0-20 scale).

Usage (from repository root):
    backend\\.venv\\Scripts\\python.exe backend\\train_models.py

Outputs saved into backend/models/:
    - linear_regression_g3.joblib  (Scikit-learn Pipeline: ColumnTransformer + LinearRegression)
    - random_forest_g3.joblib      (Scikit-learn Pipeline: ColumnTransformer + RandomForestRegressor)
    - metrics_summary.json         (Held-out test metrics, 5-fold CV metrics, feature importances)
"""

from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Tuple

import joblib
import numpy as np
import pandas as pd
from dotenv import load_dotenv
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.model_selection import KFold, cross_validate, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# Ensure backend/ imports resolve regardless of current working directory.
BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

load_dotenv(BASE_DIR / ".env")

# ---------------------------------------------------------------------------
# Feature Configuration (matches backend/services/validation_service.py and
# backend/services/model_service.py -> preprocess_student_features())
# ---------------------------------------------------------------------------
NUMERIC_FEATURES: List[str] = [
    "age",
    "Medu",
    "Fedu",
    "traveltime",
    "studytime",
    "failures",
    "freetime",
    "goout",
    "Dalc",
    "Walc",
    "health",
    "absences",
    "G1",
    "G2",
]

BINARY_FEATURES: List[str] = [
    "schoolsup",
    "famsup",
    "paid",
    "activities",
    "higher",
    "internet",
    "romantic",
]

# Column order aligned with model_service.preprocess_student_features()
FEATURE_COLUMNS: List[str] = [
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

TARGET_COLUMN = "G3"
RANDOM_STATE = 42
TEST_SIZE = 0.2
CV_FOLDS = 5


def get_data_path() -> Path:
    data_dir = BASE_DIR / os.getenv("DATA_DIR", "data")
    return data_dir / "student-mat.csv"


def get_models_dir() -> Path:
    return BASE_DIR / os.getenv("MODELS_DIR", "models")


def load_and_validate_dataset(csv_path: Path) -> pd.DataFrame:
    """
    Load student-mat.csv ONLY (395 Mathematics records).

    We intentionally exclude student-por.csv from model training because 382 students
    appear in both CSVs (risking train/test leakage) and Portuguese G3 grades sit ~2.1
    points higher with lower variance than Mathematics G3 grades.
    """
    if not csv_path.is_file():
        raise FileNotFoundError(
            f"Dataset file not found at '{csv_path}'. "
            "Place the UCI student-mat.csv file in backend/data/ before training."
        )

    df = pd.read_csv(csv_path, sep=";")

    required_cols = FEATURE_COLUMNS + [TARGET_COLUMN]
    missing_cols = [col for col in required_cols if col not in df.columns]
    if missing_cols:
        raise ValueError(f"Dataset is missing required columns: {missing_cols}")

    missing_values = int(df[required_cols].isna().sum().sum())
    if missing_values > 0:
        raise ValueError(
            f"Dataset contains {missing_values} missing values in required columns. "
            "Handle missing values before training."
        )

    return df


def build_preprocessor(
    numeric_cols: List[str],
    binary_cols: List[str],
    scale_numeric: bool,
) -> ColumnTransformer:
    """
    Build a ColumnTransformer that keeps preprocessing bundled inside the Pipeline
    so training and Flask API inference apply identical transformations.
    """
    numeric_transformer: Any = StandardScaler() if scale_numeric else "passthrough"
    categorical_transformer = OneHotEncoder(
        drop="if_binary",
        handle_unknown="ignore",
        sparse_output=False,
    )

    return ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, numeric_cols),
            ("cat", categorical_transformer, binary_cols),
        ],
        remainder="drop",
    )


def build_pipelines(
    numeric_cols: List[str],
    binary_cols: List[str],
) -> Dict[str, Pipeline]:
    """Create unfitted Scikit-learn Pipelines for both regression algorithms."""
    linear_pipeline = Pipeline(
        steps=[
            (
                "preprocessor",
                build_preprocessor(numeric_cols, binary_cols, scale_numeric=True),
            ),
            ("regressor", LinearRegression()),
        ]
    )

    rf_pipeline = Pipeline(
        steps=[
            (
                "preprocessor",
                build_preprocessor(numeric_cols, binary_cols, scale_numeric=False),
            ),
            (
                "regressor",
                RandomForestRegressor(n_estimators=200, random_state=RANDOM_STATE),
            ),
        ]
    )

    return {
        "linear_regression": linear_pipeline,
        "random_forest": rf_pipeline,
    }


def _extract_original_feature_names(
    numeric_cols: List[str],
    binary_cols: List[str],
) -> List[str]:
    """
    Return original feature names corresponding 1-to-1 with ColumnTransformer outputs
    when binary columns use OneHotEncoder(drop='if_binary').
    """
    return list(numeric_cols) + list(binary_cols)


def compute_feature_importance(
    pipeline: Pipeline,
    model_id: str,
    numeric_cols: List[str],
    binary_cols: List[str],
) -> Tuple[List[Dict[str, Any]], Dict[str, float] | None]:
    """
    Map model weights back to the original feature names.

    - linear_regression: normalized absolute coefficients |coef| / sum(|coef|)
      (also returns signed coefficients for interpretability).
    - random_forest: Gini/MSE impurity-based feature_importances_ (already sums to 1).
    """
    preprocessor: ColumnTransformer = pipeline.named_steps["preprocessor"]
    regressor = pipeline.named_steps["regressor"]
    expected_names = _extract_original_feature_names(numeric_cols, binary_cols)
    transformed_names = list(preprocessor.get_feature_names_out())

    if model_id == "linear_regression":
        raw_weights = np.asarray(regressor.coef_, dtype=float)
    elif model_id == "random_forest":
        raw_weights = np.asarray(regressor.feature_importances_, dtype=float)
    else:
        raise ValueError(f"Unsupported model_id: {model_id}")

    if len(transformed_names) != len(raw_weights):
        raise ValueError(
            f"Feature count mismatch for {model_id}: "
            f"{len(transformed_names)} names vs {len(raw_weights)} weights."
        )

    # Aggregate back to original column names (handles binary 1-to-1 and any future multi-category cols).
    abs_totals: Dict[str, float] = {name: 0.0 for name in expected_names}
    signed_coefs: Dict[str, float] | None = (
        {name: 0.0 for name in expected_names} if model_id == "linear_regression" else None
    )

    cat_encoder: OneHotEncoder = preprocessor.named_transformers_["cat"]
    cat_output_map: List[str] = []
    for col_name, categories in zip(binary_cols, cat_encoder.categories_):
        n_out = 1 if len(categories) == 2 else len(categories)
        cat_output_map.extend([col_name] * n_out)

    origin_names = list(numeric_cols) + cat_output_map
    for origin_name, weight in zip(origin_names, raw_weights):
        abs_totals[origin_name] += float(abs(weight))
        if signed_coefs is not None:
            signed_coefs[origin_name] += float(weight)

    weight_sum = sum(abs_totals.values())
    if weight_sum > 0:
        normalized = {k: v / weight_sum for k, v in abs_totals.items()}
    else:
        normalized = {k: 0.0 for k in abs_totals}

    ranked = sorted(
        (
            {"feature": name, "importance": round(score, 4)}
            for name, score in normalized.items()
        ),
        key=lambda item: item["importance"],
        reverse=True,
    )

    rounded_signed = (
        {k: round(v, 4) for k, v in signed_coefs.items()}
        if signed_coefs is not None
        else None
    )
    return ranked, rounded_signed


def evaluate_pipeline(
    pipeline: Pipeline,
    X_train: pd.DataFrame,
    y_train: pd.Series,
    X_test: pd.DataFrame,
    y_test: pd.Series,
) -> Tuple[Dict[str, float], Dict[str, float]]:
    """
    Run 5-fold CV on the training set, fit on full training set, and evaluate on the
    held-out 20% test set using MAE, RMSE, and R2.
    """
    cv = KFold(n_splits=CV_FOLDS, shuffle=True, random_state=RANDOM_STATE)
    scoring = {
        "mae": "neg_mean_absolute_error",
        "rmse": "neg_root_mean_squared_error",
        "r2": "r2",
    }
    cv_results = cross_validate(pipeline, X_train, y_train, cv=cv, scoring=scoring)

    cv_mae = -cv_results["test_mae"]
    cv_rmse = -cv_results["test_rmse"]
    cv_r2 = cv_results["test_r2"]

    cv_metrics = {
        "mae": round(float(np.mean(cv_mae)), 4),
        "rmse": round(float(np.mean(cv_rmse)), 4),
        "r2": round(float(np.mean(cv_r2)), 4),
        "mae_std": round(float(np.std(cv_mae, ddof=1)), 4),
        "rmse_std": round(float(np.std(cv_rmse, ddof=1)), 4),
        "r2_std": round(float(np.std(cv_r2, ddof=1)), 4),
    }

    # Fit final pipeline on full training split and evaluate once on untouched test split.
    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)

    test_metrics = {
        "mae": round(float(mean_absolute_error(y_test, y_pred)), 4),
        "rmse": round(float(root_mean_squared_error(y_test, y_pred)), 4),
        "r2": round(float(r2_score(y_test, y_pred)), 4),
    }

    return test_metrics, cv_metrics


def run_diagnostic_without_prior_grades(df: pd.DataFrame) -> None:
    """
    Secondary diagnostic ONLY (console output, nothing saved to disk).

    Shows how both models perform when G1 and G2 are excluded, quantifying how much
    predictive power comes from prior period grades vs. demographic/behavioral inputs.
    """
    diag_numeric = [c for c in NUMERIC_FEATURES if c not in ("G1", "G2")]
    diag_features = [c for c in FEATURE_COLUMNS if c not in ("G1", "G2")]

    X = df[diag_features]
    y = df[TARGET_COLUMN]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE
    )

    print("\n--- Diagnostic Comparison: WITHOUT G1 & G2 (19 features, NOT saved) ---")
    for model_id, pipeline in build_pipelines(diag_numeric, BINARY_FEATURES).items():
        test_metrics, cv_metrics = evaluate_pipeline(
            pipeline, X_train, y_train, X_test, y_test
        )
        print(
            f"  {model_id:18s} | "
            f"Test MAE={test_metrics['mae']:.4f}, RMSE={test_metrics['rmse']:.4f}, R2={test_metrics['r2']:.4f} | "
            f"CV MAE={cv_metrics['mae']:.4f}, RMSE={cv_metrics['rmse']:.4f}, R2={cv_metrics['r2']:.4f}"
        )


def main() -> None:
    csv_path = get_data_path()
    models_dir = get_models_dir()
    models_dir.mkdir(parents=True, exist_ok=True)

    print(f"Loading dataset: {csv_path}")
    df = load_and_validate_dataset(csv_path)
    print(f"Validated {len(df)} rows with {len(FEATURE_COLUMNS)} features + target '{TARGET_COLUMN}'.")

    X = df[FEATURE_COLUMNS]
    y = df[TARGET_COLUMN]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE
    )
    print(f"Split: {len(X_train)} train rows / {len(X_test)} test rows (80/20, random_state={RANDOM_STATE}).")

    pipelines = build_pipelines(NUMERIC_FEATURES, BINARY_FEATURES)
    artifact_filenames = {
        "linear_regression": "linear_regression_g3.joblib",
        "random_forest": "random_forest_g3.joblib",
    }

    models_summary: Dict[str, Any] = {}
    print("\n--- Primary Models: WITH G1 & G2 (21 features, saved to backend/models/) ---")
    for model_id, pipeline in pipelines.items():
        test_metrics, cv_metrics = evaluate_pipeline(
            pipeline, X_train, y_train, X_test, y_test
        )
        importance, signed_coefs = compute_feature_importance(
            pipeline, model_id, NUMERIC_FEATURES, BINARY_FEATURES
        )

        artifact_path = models_dir / artifact_filenames[model_id]
        joblib.dump(pipeline, artifact_path)

        entry: Dict[str, Any] = {
            "artifact_filename": artifact_filenames[model_id],
            "metrics": test_metrics,
            "cv_metrics": cv_metrics,
            "feature_importance": importance,
        }
        if signed_coefs is not None:
            entry["coefficients"] = signed_coefs

        models_summary[model_id] = entry

        top3 = ", ".join(f"{item['feature']}={item['importance']:.3f}" for item in importance[:3])
        print(
            f"  {model_id:18s} | "
            f"Test MAE={test_metrics['mae']:.4f}, RMSE={test_metrics['rmse']:.4f}, R2={test_metrics['r2']:.4f} | "
            f"CV MAE={cv_metrics['mae']:.4f}±{cv_metrics['mae_std']:.4f}, "
            f"RMSE={cv_metrics['rmse']:.4f}±{cv_metrics['rmse_std']:.4f}, "
            f"R2={cv_metrics['r2']:.4f}±{cv_metrics['r2_std']:.4f}"
        )
        print(f"    Saved: {artifact_path.name} | Top features: {top3}")

    trained_at = datetime.now(timezone.utc).isoformat()
    metrics_payload: Dict[str, Any] = {
        "trained_at": trained_at,
        "evaluation_split": (
            f"80/20 Train-Test Split (random_state={RANDOM_STATE}) "
            f"with {CV_FOLDS}-Fold Cross-Validation on Training Set"
        ),
        "dataset": {
            "file": csv_path.name,
            "subject": "Mathematics",
            "total_rows": int(len(df)),
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
            "feature_count": len(FEATURE_COLUMNS),
            "numeric_features": NUMERIC_FEATURES,
            "binary_features": BINARY_FEATURES,
            "target_variable": TARGET_COLUMN,
            "selection_note": (
                "Trained on student-mat.csv only to avoid data leakage from the "
                "382 overlapping students between Math and Portuguese CSVs."
            ),
        },
        "models": models_summary,
    }

    metrics_path = models_dir / "metrics_summary.json"
    with metrics_path.open("w", encoding="utf-8") as fh:
        json.dump(metrics_payload, fh, indent=2)
    print(f"\nSaved evaluation report: {metrics_path}")

    # Secondary diagnostic (printed only, does NOT modify saved artifacts)
    run_diagnostic_without_prior_grades(df)


if __name__ == "__main__":
    main()
