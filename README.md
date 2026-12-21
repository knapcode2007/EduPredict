# EduPredict ML – Student Performance Prediction System

A full-stack educational analytics dashboard and Scikit-learn machine learning application that predicts students' final Mathematics examination grades (`G3`, `0–20` scale) using the official **UCI Student Performance Dataset**.

> **Current Status**: Both regression pipelines (`LinearRegression` and `RandomForestRegressor`) are trained on genuine UCI data (`backend/data/student-mat.csv`), serialized in `backend/models/`, and served live through Flask REST APIs to the React dashboard.

---

## Project Structure

```text
EduPredict/
├── src/                        # React 19 + Vite + TypeScript + Tailwind v4 frontend
│   ├── components/             # Sidebar, TopBar, StatusIndicator
│   ├── pages/                  # Dashboard, Prediction, Model Insights, Dataset Explorer, About
│   ├── services/api.ts         # Centralized HTTP client (normalizes VITE_API_BASE_URL)
│   ├── hooks/useDashboardData.ts
│   ├── types/api.ts
│   ├── App.tsx
│   └── main.tsx
├── backend/                    # Python 3.13 + Flask + Flask-CORS API
│   ├── app.py                  # Flask application factory & CORS configuration
│   ├── train_models.py         # Reproducible training, CV evaluation & artifact export
│   ├── routes/                 # health.py, models.py, dataset.py, predict.py
│   ├── services/               # model_service.py, dataset_service.py, validation_service.py
│   ├── tests/test_api.py       # Pytest API & validation unit tests
│   ├── models/                 # Trained .joblib pipelines & metrics_summary.json
│   ├── data/                   # Official UCI CSVs (student-mat.csv, student-por.csv)
│   ├── requirements.txt
│   └── .env.example
├── server.ts                   # Optional Express + Vite bridge on port 3000
├── .env.example
├── ML_GUIDE.md
└── README.md
```

---

## Windows Local Setup Instructions

### 1. Frontend Setup (React + Vite)

In PowerShell (using `npm.cmd` / `npx.cmd` if PowerShell execution policy blocks `.ps1` scripts):

```powershell
npm.cmd install
Copy-Item .env.example .env
```

`.env` keeps:

```env
VITE_API_BASE_URL=http://localhost:5000/api
FLASK_BACKEND_URL=http://localhost:5000
```

`src/services/api.ts` automatically normalizes trailing `/api` so requests always hit `http://localhost:5000/api/...` without double-prefixing.

### 2. Backend Setup (Python + Flask)

Create the virtual environment and install dependencies:

```powershell
# Use your installed Python 3.13 path if `python` points to the Microsoft Store alias
C:\Users\naksh\AppData\Local\Programs\Python\Python313\python.exe -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install --upgrade pip
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
Copy-Item backend\.env.example backend\.env
```

> **Windows Smart App Control Note:** `backend/requirements.txt` pins `scikit-learn==1.9.1` because `scikit-learn 1.10.0` triggered a Windows Application Control DLL block on `_target_encoder_fast.pyd` during local testing.

### 3. Train / Retrain ML Models

With `student-mat.csv` (395 rows, semicolon-delimited) placed in `backend/data/`:

```powershell
backend\.venv\Scripts\python.exe backend\train_models.py
```

This trains both Scikit-learn `Pipeline` models (`ColumnTransformer` + regressor) using the 21 validated input features and exports:
- `backend/models/linear_regression_g3.joblib`
- `backend/models/random_forest_g3.joblib`
- `backend/models/metrics_summary.json`

`backend/services/model_service.py` checks each artifact's file `mtime`, so retrained `.joblib` models are reloaded automatically without restarting Flask.

### 4. Run the Application Locally

Start Flask in terminal 1:

```powershell
backend\.venv\Scripts\python.exe backend\app.py
```

Start the Vite dev server in terminal 2:

```powershell
npx.cmd vite --port 5173
```

Open `http://localhost:5173` (Flask CORS allows `http://localhost:3000`, `http://127.0.0.1:3000`, and `http://localhost:5173`).

---

## Genuine Model Evaluation Summary

Trained strictly on **`backend/data/student-mat.csv`** (395 Mathematics records, **316 train / 79 test**, `80/20` split, `random_state=42`, 5-fold CV on the training set):

| Model | Test MAE | Test RMSE | Test R² | 5-Fold CV MAE | 5-Fold CV RMSE | 5-Fold CV R² |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Linear Regression** | `1.5016` | `2.2655` | `0.7497` | `1.3040 ± 0.2764` | `1.8822 ± 0.4480` | `0.8248 ± 0.0365` |
| **Random Forest Regressor** | `1.0761` | `1.8425` | `0.8344` | `0.9871 ± 0.2084` | `1.5960 ± 0.4918` | `0.8741 ± 0.0421` |

*Metrics are in grade points (`0–20` scale).*

### Important Limitations (`G1`/`G2` & Dataset Scope)
- **Why `student-mat.csv` only for training:** Math and Portuguese share **382 overlapping students** across `student-mat.csv` and `student-por.csv`, and Portuguese `G3` averages ~2.1 points higher with fewer zeros (`2.31%` vs. `9.62%`). Training on Math only prevents train/test leakage and distribution mixing. *(Note: the Dataset Explorer & Dashboard G3 distribution currently display combined counts across both local CSV files: 1,044 course records.)*
- **Impact of `G1` & `G2`:** In our diagnostic run excluding `G1` and `G2` (19 features), test `R²` dropped sharply to `0.0654` (Linear Regression) and `0.2340` (Random Forest), showing that strong late-semester accuracy relies heavily on prior period grades.
- **`G3 == 0` anomaly:** All 38 Mathematics students with `G3 == 0` have `absences == 0` (likely non-sitting final exams), creating a non-linear split captured by Random Forest (`absences` ranks #2 in Random Forest feature importance despite near-zero linear correlation).

---

## Testing & Verification

```powershell
# Frontend type-check and production build
npx.cmd tsc --noEmit
npm.cmd run build

# Backend API & validation unit tests
backend\.venv\Scripts\python.exe -m pytest backend\tests
```

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check and `ml_ready` flag |
| `GET` | `/api/model-status` | `.joblib` artifact status, timestamps, and session request counters |
| `GET` | `/api/model-metrics` | Real MAE, RMSE, R², and 21-feature importance rankings from `metrics_summary.json` |
| `GET` | `/api/dataset-stats` | UCI Student Performance schema, 33 attributes, and local CSV ingestion counts |
| `POST` | `/api/predict` | Validates 21 student inputs and runs Scikit-learn inference (`200`, `400 INVALID_INPUT`, or `503 MODEL_NOT_TRAINED`) |
