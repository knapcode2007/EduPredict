"""
EduPredict ML - Flask Backend Entry Point.

Serves modular REST API routes for health checks, model status, evaluation metrics,
dataset metadata, and student performance prediction.
"""

import os
import sys
from pathlib import Path
from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS

BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

load_dotenv(BASE_DIR / ".env")

from routes.health import health_bp
from routes.models import models_bp
from routes.dataset import dataset_bp
from routes.predict import predict_bp


def create_app() -> Flask:
    load_dotenv(BASE_DIR / ".env")

    app = Flask(__name__)

    raw_origins = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173",
    )
    allowed_origins = [
        origin.strip().rstrip("/")
        for origin in raw_origins.split(",")
        if origin.strip()
    ]
    CORS(app, resources={r"/api/*": {"origins": allowed_origins}})

    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(models_bp, url_prefix="/api")
    app.register_blueprint(dataset_bp, url_prefix="/api")
    app.register_blueprint(predict_bp, url_prefix="/api")

    @app.errorhandler(404)
    def not_found(_error):
        return jsonify({"status": "error", "code": "NOT_FOUND", "message": "API endpoint not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(_error):
        return jsonify({"status": "error", "code": "METHOD_NOT_ALLOWED", "message": "HTTP method not allowed."}), 405

    @app.errorhandler(500)
    def internal_error(_error):
        return jsonify({"status": "error", "code": "INTERNAL_ERROR", "message": "An unexpected server error occurred."}), 500

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("FLASK_PORT", "5000"))
    debug = os.getenv("FLASK_ENV", "development") == "development"
    app.run(host="0.0.0.0", port=port, debug=debug)
