from datetime import datetime, timedelta,date
from pathlib import Path
from typing import Any
import joblib
import pandas as pd
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import DEFAULT_HOUSEHOLD_ID, MODELS_DIR
from app.models.entities import MeterReading

DAILY_FEATURES = ["lag_1", "lag_7", "lag_14", "day_of_week", "month"]
HALF_HOURLY_FEATURES = ["lag_1", "lag_2", "lag_48", "lag_336", "hour", "minute", "day_of_week", "month"]

class ForecastUnavailable(RuntimeError):
    pass

class ModelRegistry:
    """Loads notebook-exported models and refreshes a cached model if its file changes."""
    def __init__(self):
        self._cache: dict[str, tuple[float, Any, list[str]]] = {}

    def _load(self, key: str, model_filename: str, features_filename: str, defaults: list[str]):
        model_path = MODELS_DIR / model_filename
        features_path = MODELS_DIR / features_filename
        if not model_path.exists():
            raise ForecastUnavailable(
                f"Missing model artifact: {model_path.name}. Copy your exported Kaggle artifact into backend/models/ and restart the API."
            )
        mtime = model_path.stat().st_mtime
        if features_path.exists():
            mtime = max(mtime, features_path.stat().st_mtime)
        cached = self._cache.get(key)
        if cached and cached[0] == mtime:
            return cached[1], cached[2]
        try:
            model = joblib.load(model_path)
            features = joblib.load(features_path) if features_path.exists() else defaults
        except Exception as exc:
            raise ForecastUnavailable(
                f"Could not load {model_filename}. Check that the artifact is intact and scikit-learn/joblib versions are compatible: {exc}"
            ) from exc
        features = list(features)
        if set(features) != set(defaults):
            raise ForecastUnavailable(
                f"Unexpected feature list in {features_filename}: {features}. Expected {defaults}."
            )
        self._cache[key] = (mtime, model, features)
        return model, features

    def daily(self):
        return self._load("daily", "wattwise_daily_model.pkl", "wattwise_daily_features.pkl", DAILY_FEATURES)

    def half_hourly(self):
        return self._load("half_hourly", "wattwise_halfhourly_model.pkl", "wattwise_halfhourly_features.pkl", HALF_HOURLY_FEATURES)

    def status(self) -> dict:
        files = {
            "daily_random_forest": ["wattwise_daily_model.pkl", "wattwise_daily_features.pkl"],
            "half_hourly_random_forest": ["wattwise_halfhourly_model.pkl", "wattwise_halfhourly_features.pkl"],
            "lstm_experiment": ["wattwise_lstm_experiment.keras", "wattwise_lstm_X_scaler.pkl", "wattwise_lstm_y_scaler.pkl"],
        }
        result = {}
        for name, names in files.items():
            present = [name for name in names if (MODELS_DIR / name).exists()]
            result[name] = {"ready": len(present) == len(names), "present": present, "required": names}
        result["artifact_directory"] = str(MODELS_DIR)
        result["notes"] = [
            "Daily and half-hourly production forecasts use the exported Random Forest models.",
            "The LSTM is retained as an evaluated experiment; this API does not use it for production forecasts.",
            "The half-hourly Random Forest was trained on a 100-household sample. Generalisation to new meters has not been established.",
        ]
        return result

registry = ModelRegistry()


def _get_history(db: Session, interval_type: str, household_id: str):
    stmt = select(MeterReading).where(
        MeterReading.household_id == household_id,
        MeterReading.interval_type == interval_type,
    ).order_by(MeterReading.reading_time.asc())
    rows = db.execute(stmt).scalars().all()
    return rows


def forecast_daily(db: Session, days: int = 7, household_id: str = DEFAULT_HOUSEHOLD_ID) -> dict:
    if not 1 <= days <= 14:
        raise ValueError("days must be between 1 and 14.")
    model, features = registry.daily()
    rows = _get_history(db, "daily", household_id)
    if not rows:
        raise ForecastUnavailable("No daily meter history is imported yet. Import a one-household daily CSV first.")
    history: dict[datetime.date, float] = {r.reading_time.date(): r.consumption_kwh for r in rows}
    last_date = max(history)
    points = []
    for offset in range(1, days + 1):
        target_date = last_date + timedelta(days=offset)
        feature_values = {
            "lag_1": history.get(target_date - timedelta(days=1)),
            "lag_7": history.get(target_date - timedelta(days=7)),
            "lag_14": history.get(target_date - timedelta(days=14)),
            "day_of_week": target_date.weekday(),
            "month": target_date.month,
        }
        missing = [name for name in ("lag_1", "lag_7", "lag_14") if feature_values[name] is None]
        if missing:
            raise ForecastUnavailable(
                f"Cannot forecast {target_date}: historical values are missing for {', '.join(missing)}. Import a continuous daily history with at least 14 days."
            )
        X = pd.DataFrame([[feature_values[name] for name in features]], columns=features)
        prediction = max(0.0, float(model.predict(X)[0]))
        history[target_date] = prediction
        points.append({"timestamp": datetime.combine(target_date, datetime.min.time()), "predicted_kwh": round(prediction, 4)})
    return {
        "interval_type": "daily",
        "horizon": days,
        "model_name": "Random Forest Regressor",
        "strategy": "Recursive multi-step forecast using lag_1, lag_7 and lag_14. Later horizons use earlier predictions as inputs.",
        "points": points,
        "note": "Model trained and tested on the London Smart Meter dataset. Multi-day values are recursive estimates, not guaranteed future consumption.",
    }


def forecast_half_hourly(db: Session, steps: int = 48, household_id: str = DEFAULT_HOUSEHOLD_ID) -> dict:
    if not 1 <= steps <= 96:
        raise ValueError("steps must be between 1 and 96.")
    model, features = registry.half_hourly()
    rows = _get_history(db, "half_hourly", household_id)
    if not rows:
        raise ForecastUnavailable("No half-hourly meter history is imported yet. Import a one-household half-hourly CSV first.")
    history: dict[datetime, float] = {r.reading_time: r.consumption_kwh for r in rows}
    latest = max(history)
    points = []
    for offset in range(1, steps + 1):
        target_time = latest + timedelta(minutes=30 * offset)
        lag_values = {
            "lag_1": history.get(target_time - timedelta(minutes=30)),
            "lag_2": history.get(target_time - timedelta(minutes=60)),
            "lag_48": history.get(target_time - timedelta(hours=24)),
            "lag_336": history.get(target_time - timedelta(days=7)),
        }
        missing = [key for key, value in lag_values.items() if value is None]
        if missing:
            raise ForecastUnavailable(
                f"Cannot forecast {target_time}: required history is missing for {', '.join(missing)}. Import at least 7 days of continuous 30-minute readings."
            )
        feature_values = {
            **lag_values,
            "hour": target_time.hour,
            "minute": target_time.minute,
            "day_of_week": target_time.weekday(),
            "month": target_time.month,
        }
        X = pd.DataFrame([[feature_values[name] for name in features]], columns=features)
        prediction = max(0.0, float(model.predict(X)[0]))
        history[target_time] = prediction
        points.append({"timestamp": target_time, "predicted_kwh": round(prediction, 5)})
    return {
        "interval_type": "half_hourly",
        "horizon": steps,
        "model_name": "Random Forest Regressor",
        "strategy": "Recursive multi-step forecast using the previous interval, 1-hour, 24-hour and 7-day lags.",
        "points": points,
        "note": "The half-hourly model was trained on a sample of 100 London households. This forecast is an experimental estimate and has not been validated for arbitrary new households.",
    }

def forecast_daily_manual(
    target_date: date,
    lag_1: float,
    lag_7: float,
    lag_14: float
) -> dict:

    model, features = registry.daily()

    feature_values = {
        "lag_1": lag_1,
        "lag_7": lag_7,
        "lag_14": lag_14,
        "day_of_week": target_date.weekday(),
        "month": target_date.month,
    }

    X = pd.DataFrame(
        [[feature_values[name] for name in features]],
        columns=features
    )

    prediction = max(0.0, float(model.predict(X)[0]))

    return {
        "interval_type": "daily",
        "horizon": 1,
        "model_name": "Random Forest Regressor",
        "strategy": "Manual lag-based next-day prediction.",
        "points": [
            {
                "timestamp": datetime.combine(
                    target_date,
                    datetime.min.time()
                ),
                "predicted_kwh": round(prediction, 4)
            }
        ],
        "note": (
            "Prediction generated using manually supplied lag_1, "
            "lag_7 and lag_14 values. This is an estimate, "
            "not guaranteed future consumption."
        )
    }
