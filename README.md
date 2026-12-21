# EduPredict ML – Student Performance Prediction System

A full-stack educational analytics dashboard and machine learning integration architecture built for predicting student final examination grades (`G3` out of `20`) using the **UCI Student Performance Dataset**.

> **Current ML Status**: All backend API contracts, input validation, and frontend visualizations are wired and functional. Prediction and evaluation metrics intentionally report `"Awaiting model training"` until genuine Scikit-learn models are trained and saved into `backend/models/`.

---

## Project Structure

```text
EduPredict-ML/
├── src/                        # React + Vite + TypeScript + Tailwind frontend
│   ├── components/             # Sidebar, TopBar, StatusIndicator
│   ├── pages/                  # Dashboard, Prediction, Model Insights, Dataset Explorer, About
│   ├── services/api.ts         # Centralized HTTP client (uses VITE_API_BASE_URL)
│   ├── hooks/useDashboardData.ts
│   ├── types/api.ts
│   ├── App.tsx
│   └── main.tsx
├── backend/                    # Python + Flask + Flask-CORS API
│   ├── app.py                  # Flask application factory & CORS configuration
│   ├── routes/                 # health.py, models.py, dataset.py, predict.py
│   ├── services/               # model_service.py, dataset_service.py, validation_service.py
│   ├── models/                 # Serialized .joblib pipelines & metrics_summary.json
│   ├── data/                   # UCI CSV files (student-mat.csv, student-por.csv)
│   ├── requirements.txt
│   └── .env.example
├── server.ts                   # Express + Vite bridge on port 3000 (optional Flask proxy)
├── .env.example
├── ML_GUIDE.md                 # Antigravity Scikit-learn integration guide
└── README.md
```

---

## Local Setup Instructions

### 1. Frontend Setup (React + Vite)

```bash
npm install
cp .env.example .env
```

To point the frontend directly at the Python Flask backend, set in `.env`:

```env
VITE_API_BASE_URL="http://localhost:5000"
```

Or leave `VITE_API_BASE_URL=""` and set `FLASK_BACKEND_URL="http://127.0.0.1:5000"` to let `server.ts` proxy `/api/*` requests to Flask on port 5000.

Start the frontend / integrated server on port 3000:

```bash
npm run dev
```

### 2. Backend Setup (Python + Flask)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python app.py
```

The Flask API will start on `http://localhost:5000` with CORS enabled for `http://localhost:3000` and `http://localhost:5173`.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check and ML readiness flag |
| `GET` | `/api/model-status` | Model artifact status (`linear_regression_g3.joblib`, `random_forest_g3.joblib`) and session request counters |
| `GET` | `/api/model-metrics` | MAE, RMSE, R², and feature importance arrays (or awaiting-training state) |
| `GET` | `/api/dataset-stats` | UCI Student Performance schema, 33 attributes, and local CSV ingestion counts |
| `POST` | `/api/predict` | Validates student inputs and runs Scikit-learn prediction (returns `503 MODEL_NOT_TRAINED` until `.joblib` artifacts exist) |
