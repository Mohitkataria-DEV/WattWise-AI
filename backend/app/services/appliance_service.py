from sqlalchemy.orm import Session
from app.core.config import DEFAULT_HOUSEHOLD_ID
from app.models.entities import Appliance, HouseholdSettings


def appliance_estimates(appliance: Appliance, tariff_rate: float) -> dict:
    daily = (appliance.rated_power_w * appliance.hours_per_day * appliance.quantity) / 1000.0
    monthly = daily * appliance.days_per_month
    return {
        "id": appliance.id,
        "name": appliance.name,
        "category": appliance.category,
        "rated_power_w": appliance.rated_power_w,
        "hours_per_day": appliance.hours_per_day,
        "days_per_month": appliance.days_per_month,
        "quantity": appliance.quantity,
        "is_active": appliance.is_active,
        "notes": appliance.notes,
        "estimated_daily_kwh": round(daily, 3),
        "estimated_monthly_kwh": round(monthly, 3),
        "estimated_monthly_cost": round(monthly * tariff_rate, 2),
    }


def get_tariff(db: Session, household_id: str = DEFAULT_HOUSEHOLD_ID) -> tuple[float, str]:
    settings = db.get(HouseholdSettings, household_id)
    if settings is None:
        return 8.0, "INR"
    return settings.tariff_rate, settings.currency
