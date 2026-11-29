from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.config import DEFAULT_HOUSEHOLD_ID
from app.core.database import get_db
from app.models.entities import HouseholdSettings
from app.schemas.common import SettingsOut, SettingsUpdate

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("/tariff", response_model=SettingsOut)
def read_tariff(db: Session = Depends(get_db)):
    item = db.get(HouseholdSettings, DEFAULT_HOUSEHOLD_ID)

    if item is None:
        raise HTTPException(
            status_code=500,
            detail="Household settings have not been initialised."
        )

    return {
        "household_id": item.household_id,
        "tariff_rate": item.tariff_rate,
        "currency": item.currency,
        "monthly_limit_kwh": item.monthly_limit_kwh
    }


@router.put("/tariff", response_model=SettingsOut)
def update_tariff(
    payload: SettingsUpdate,
    db: Session = Depends(get_db)
):
    item = db.get(HouseholdSettings, DEFAULT_HOUSEHOLD_ID)

    if item is None:
        raise HTTPException(
            status_code=500,
            detail="Household settings have not been initialised."
        )

    item.tariff_rate = payload.tariff_rate
    item.currency = payload.currency.upper()

    if payload.monthly_limit_kwh is not None:
        item.monthly_limit_kwh = payload.monthly_limit_kwh

    db.commit()
    db.refresh(item)

    return {
        "household_id": item.household_id,
        "tariff_rate": item.tariff_rate,
        "currency": item.currency,
        "monthly_limit_kwh": item.monthly_limit_kwh
    }