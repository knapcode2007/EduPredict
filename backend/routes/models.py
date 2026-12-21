"""Model status and evaluation metrics endpoints."""

from flask import Blueprint, jsonify
from services.model_service import get_model_metrics_payload, get_model_status_payload

models_bp = Blueprint("models", __name__)


@models_bp.route("/model-status", methods=["GET"])
def get_model_status():
    return jsonify(get_model_status_payload()), 200


@models_bp.route("/model-metrics", methods=["GET"])
def get_model_metrics():
    return jsonify(get_model_metrics_payload()), 200
