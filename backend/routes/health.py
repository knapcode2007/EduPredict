"""Health check endpoint."""

from datetime import datetime, timezone
from flask import Blueprint, jsonify
from services.model_service import is_any_model_ready

health_bp = Blueprint("health", __name__)


@health_bp.route("/health", methods=["GET"])
def get_health():
    return jsonify(
        {
            "status": "ok",
            "service": "EduPredict ML API",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "environment": "flask",
            "ml_ready": is_any_model_ready(),
        }
    ), 200
