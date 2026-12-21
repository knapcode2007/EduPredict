# ML Integration Guide (Google Antigravity)

This guide documents the exact integration contract for training and connecting genuine Scikit-learn regression models to **EduPredict ML**.

---

## 1. Dataset Placement

Download the **UCI Student Performance Dataset** (`student-mat.csv` and/or `student-por.csv`, semicolon `;` delimited) from:
`https://archive.ics.uci.edu/dataset/320/student+performance`

Place the CSV files in:

```text
backend/data/student-mat.csv
backend/data/student-por.csv
```

Once placed, `GET /api/dataset-stats` automatically detects row counts and computes the real `G3` grade distribution chart on the Dashboard.

---

## 2. Files for Antigravity to Modify or Populate

1. **Create a training script** (e.g., `backend/train_models.py`) using `pandas`, `numpy`, `scikit-learn`, and `joblib`.
2. **Export trained Scikit-learn `Pipeline` artifacts** into `backend/models/`:
   - `backend/models/linear_regression_g3.joblib`
   - `backend/models/random_forest_g3.joblib`
3. **Export evaluation metrics** to `backend/models/metrics_summary.json` (format shown below).
4. **Verify / align feature columns** in `backend/services/model_service.py` inside `preprocess_student_features(validated_input)` and `predict_student_grade(validated_input, model_choice)`.

---

## 3. Expected Feature Schema for Training Pipelines

The prediction endpoint (`backend/routes/predict.py` -> `backend/services/validation_service.py`) validates and passes the following 21 features into `preprocess_student_features()`:

- **Numeric / Ordinal**: `age`, `Medu`, `Fedu`, `traveltime`, `studytime`, `failures`, `freetime`, `goout`, `Dalc`, `Walc`, `health`, `absences`, `G1`, `G2`
- **Binary (`"yes"` / `"no"`)**: `schoolsup`, `famsup`, `paid`, `activities`, `higher`, `internet`, `romantic`

Build each Scikit-learn model as a `Pipeline` wrapping a `ColumnTransformer` (e.g., `OneHotEncoder(handle_unknown="ignore")` for binary columns + `StandardScaler()` for numeric columns) so `estimator.predict(features_df)` accepts the single-row `pandas.DataFrame` directly.

---

## 4. `backend/models/metrics_summary.json` Schema

Write genuine test-set evaluation results to `backend/models/metrics_summary.json`:

```json
{
  "evaluation_split": "80/20 Train-Test Split (random_state=42)",
  "models": {
    "linear_regression": {
      "metrics": {
        "mae": 1.12,
        "rmse": 1.65,
        "r2": 0.84
      },
      "feature_importance": [
        { "feature": "G2", "importance": 0.62 },
        { "feature": "G1", "importance": 0.24 }
      ]
    },
    "random_forest": {
      "metrics": {
        "mae": 1.04,
        "rmse": 1.52,
        "r2": 0.87
      },
      "feature_importance": [
        { "feature": "G2", "importance": 0.78 },
        { "feature": "absences", "importance": 0.08 }
      ]
    }
  }
}
```

Once `.joblib` files and `metrics_summary.json` are present and you run the Flask server (`python backend/app.py` with `FLASK_BACKEND_URL=http://127.0.0.1:5000` or `VITE_API_BASE_URL=http://localhost:5000`), all pages—Dashboard, Student Performance Prediction, and Model Insights—will immediately display live model outputs and metrics.
