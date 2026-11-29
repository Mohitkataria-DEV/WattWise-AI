from fastapi import APIRouter
from app.core.config import MODELS_DIR
from app.services.forecast_service import registry

router = APIRouter(tags=["System"])

@router.get("/health")
def health():
    return {
        "status": "ok",
        "service": "WattWise AI API",
        "model_directory_exists": MODELS_DIR.exists(),
    }

@router.get("/models/status")
def model_status():
    return registry.status()

@router.get("/extensions/status")
def extension_status():
    return {
        "computer_vision": {"status": "planned", "purpose": "Appliance QR/barcode recognition and specification-label OCR."},
        "assistant": {"status": "planned", "purpose": "RAG/semantic energy assistant grounded in household records and trusted energy references."},
        "note": "These extension points are intentionally not presented as implemented features yet.",
    }

@router.get("/forecast/metrics")
def forecast_metrics():
    return {
        "daily": {
            "unit": "kWh/day",
            "validation": {
                "linear_regression": {"mae": 1.6412, "rmse": 2.6777},
                "decision_tree": {"mae": 1.6027, "rmse": 2.6562},
                "random_forest": {"mae": 1.5822, "rmse": 2.6278},
                "hist_gradient_boosting": {"mae": 1.5937, "rmse": 2.6604},
            },
            "test": {
                "previous_day_baseline": {"mae": 2.5673, "rmse": 4.4795},
                "random_forest": {"mae": 2.2215, "rmse": 3.9351},
            },
            "note": "Daily test comparison reported for Random Forest versus previous-day baseline. Daily LSTM experiment was not included in the supplied notebook output.",
        },
        "half_hourly": {
            "unit": "kWh per 30-minute interval",
            "test": {
                "previous_interval_baseline": {"mae": 0.0908, "rmse": 0.21569},
                "same_time_yesterday_baseline": {"mae": 0.12823, "rmse": 0.26973},
                "random_forest": {"mae": 0.08147, "rmse": 0.17185},
                "hist_gradient_boosting": {"mae": 0.0826, "rmse": 0.17287},
            },
            "same_test_rows_lstm_comparison": {
                "random_forest": {"mae": 0.08158, "rmse": 0.17201},
                "lstm": {"mae": 0.10716, "rmse": 0.21337},
            },
            "note": "The fair LSTM comparison used the same valid test observations. Half-hourly models were developed using a 100-household sample.",
        },
        "source": "Metrics transcribed from the user's supplied Kaggle notebook results; they have not been independently rerun in this API.",
    }
