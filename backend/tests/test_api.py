"""API unit tests for EduPredict ML Flask backend."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from backend.app import create_app


DEFAULT_VALID_PAYLOAD = {
    "model_choice": "random_forest",
    "age": 17,
    "Medu": 3,
    "Fedu": 3,
    "traveltime": 1,
    "studytime": 2,
    "failures": 0,
    "absences": 4,
    "G1": 12,
    "G2": 13,
    "freetime": 3,
    "goout": 3,
    "Dalc": 1,
    "Walc": 2,
    "health": 4,
    "schoolsup": "no",
    "famsup": "yes",
    "paid": "no",
    "activities": "yes",
    "higher": "yes",
    "internet": "yes",
    "romantic": "no",
}


@pytest.fixture()
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


def test_health_endpoint(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "ok"
    assert data["environment"] == "flask"
    assert data["ml_ready"] is True


def test_model_status_endpoint(client):
    resp = client.get("/api/model-status")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "ready"
    assert data["ml_ready"] is True
    models = {m["id"]: m for m in data["available_models"]}
    assert set(models.keys()) == {"linear_regression", "random_forest"}
    for model in models.values():
        assert model["trained"] is True
        assert model["artifact_present"] is True


def test_model_metrics_endpoint(client):
    resp = client.get("/api/model-metrics")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "ready"
    assert data["ml_ready"] is True
    for model in data["models"]:
        for key in ("mae", "rmse", "r2"):
            assert isinstance(model["metrics"][key], (int, float))
        assert isinstance(model["feature_importance"], list)
        assert len(model["feature_importance"]) == 21


def test_dataset_stats_endpoint(client):
    resp = client.get("/api/dataset-stats")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "ingested"
    assert data["files"]["student-mat.csv"]["present"] is True
    assert data["files"]["student-mat.csv"]["actual_records"] == 395
    assert data["files"]["student-por.csv"]["present"] is True
    assert data["files"]["student-por.csv"]["actual_records"] == 649
    assert data["ingested_records"] == 1044
    assert data["grade_distribution_available"] is True
    assert sum(item["count"] for item in data["grade_distribution"]) == 1044


@pytest.mark.parametrize("model_choice", ["linear_regression", "random_forest"])
def test_predict_valid_payload(client, model_choice):
    before = client.get("/api/model-status").get_json()["prediction_stats"]

    payload = {**DEFAULT_VALID_PAYLOAD, "model_choice": model_choice}
    resp = client.post("/api/predict", json=payload)
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "success"
    assert data["model_used"] == model_choice
    assert data["scale_max"] == 20
    assert 0.0 <= data["predicted_grade"] <= 20.0
    assert data["performance_category"] in {"Excellent", "Good", "Satisfactory", "At Risk"}

    after = client.get("/api/model-status").get_json()["prediction_stats"]
    assert after["total_requests"] == before["total_requests"] + 1
    assert after["successful_predictions"] == before["successful_predictions"] + 1


def test_predict_rejects_boolean(client):
    payload = {**DEFAULT_VALID_PAYLOAD, "age": True, "G1": False}
    resp = client.post("/api/predict", json=payload)
    assert resp.status_code == 400
    data = resp.get_json()
    assert data["code"] == "INVALID_INPUT"
    assert "age" in data["errors"]
    assert "G1" in data["errors"]


def test_predict_rejects_nan_and_infinity(client):
    raw_body = json.dumps({**DEFAULT_VALID_PAYLOAD, "G1": float("nan"), "G2": float("inf")})
    resp = client.post("/api/predict", data=raw_body, content_type="application/json")
    assert resp.status_code == 400
    data = resp.get_json()
    assert data["code"] == "INVALID_INPUT"
    assert "G1" in data["errors"]
    assert "G2" in data["errors"]


def test_predict_rejects_float_for_integer_field(client):
    payload = {**DEFAULT_VALID_PAYLOAD, "absences": 4.5, "studytime": 2.0}
    resp = client.post("/api/predict", json=payload)
    assert resp.status_code == 400
    data = resp.get_json()
    assert data["code"] == "INVALID_INPUT"
    assert "absences" in data["errors"]
    assert "studytime" in data["errors"]


def test_predict_rejects_out_of_range_g1(client):
    payload = {**DEFAULT_VALID_PAYLOAD, "G1": 25}
    resp = client.post("/api/predict", json=payload)
    assert resp.status_code == 400
    data = resp.get_json()
    assert data["code"] == "INVALID_INPUT"
    assert "G1" in data["errors"]


def test_predict_rejects_malformed_json(client):
    resp = client.post("/api/predict", data="{invalid json", content_type="application/json")
    assert resp.status_code == 400
    data = resp.get_json()
    assert data["code"] == "INVALID_INPUT"
    assert "_root" in data["errors"]


def test_predict_rejects_json_array(client):
    resp = client.post("/api/predict", json=[1, 2, 3])
    assert resp.status_code == 400
    data = resp.get_json()
    assert data["code"] == "INVALID_INPUT"
    assert "_root" in data["errors"]
