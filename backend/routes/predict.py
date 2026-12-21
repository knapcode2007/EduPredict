"""Student performance prediction endpoint."""

from flask import Blueprint, jsonify, request
from services.model_service import ModelNotTrainedError, predict_student_grade
from services.validation_service import validate_prediction_payload

predict_bp = Blueprint("predict", __name__)


@predict_bp.route("/predict", methods=["POST"])
def post_predict():
    payload = request.get_json(silent=True)
    validated, model_choice, errors = validate_prediction_payload(payload)

    if errors or validated is None:
        return jsonify(
            {
                "status": "validation_error",
                "code": "INVALID_INPUT",
                "message": "One or more student academic features are invalid.",
                "errors": errors,
            }
        ), 400

    try:
        result = predict_student_grade(validated, model_choice=model_choice)
        return jsonify(result), 200
    except ModelNotTrainedError as exc:
        return jsonify(
            {
                "status": "unavailable",
                "code": "MODEL_NOT_TRAINED",
                "message": str(exc),
                "requested_model": model_choice,
                "validated_input": validated,
                "next_step": (
                    "Train Scikit-learn models on the UCI Student Performance dataset and export "
                    "linear_regression_g3.joblib / random_forest_g3.joblib into backend/models/."
                ),
            }
        ), 503
