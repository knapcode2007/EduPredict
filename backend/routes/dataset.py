"""Dataset statistics and UCI schema endpoint."""

from flask import Blueprint, jsonify
from services.dataset_service import get_dataset_stats_payload

dataset_bp = Blueprint("dataset", __name__)


@dataset_bp.route("/dataset-stats", methods=["GET"])
def get_dataset_stats():
    return jsonify(get_dataset_stats_payload()), 200
