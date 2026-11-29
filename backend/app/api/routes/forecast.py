from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.common import ForecastOut
from app.services.forecast_service import ForecastUnavailable, forecast_daily, forecast_half_hourly
from app.schemas.common import ManualDailyForecastRequest
from app.services.forecast_service import forecast_daily_manual

router = APIRouter(prefix="/forecast", tags=["Forecasting"])

@router.get("/daily", response_model=ForecastOut)
def daily_forecast(days: int = Query(7, ge=1, le=14), db: Session = Depends(get_db)):
    try:
        return forecast_daily(db, days)
    except ForecastUnavailable as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

@router.get("/half-hourly", response_model=ForecastOut)
def half_hourly_forecast(steps: int = Query(48, ge=1, le=96), db: Session = Depends(get_db)):
    try:
        return forecast_half_hourly(db, steps)
    except ForecastUnavailable as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

@router.post("/daily/manual", response_model=ForecastOut)
def manual_daily_forecast(payload: ManualDailyForecastRequest):
    try:
        return forecast_daily_manual(
            target_date=payload.target_date,
            lag_1=payload.lag_1,
            lag_7=payload.lag_7,
            lag_14=payload.lag_14,
        )
    except ForecastUnavailable as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
