from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import DEFAULT_HOUSEHOLD_ID
from app.models.entities import Appliance
from app.services.appliance_service import get_tariff


def get_recommendations(db: Session, household_id: str = DEFAULT_HOUSEHOLD_ID) -> list[dict]:
    tariff, currency = get_tariff(db, household_id)
    appliances = db.execute(select(Appliance).where(
        Appliance.household_id == household_id,
        Appliance.is_active.is_(True),
    )).scalars().all()
    ranked = []
    for appliance in appliances:
        daily_kwh = appliance.rated_power_w * appliance.hours_per_day * appliance.quantity / 1000
        monthly_kwh = daily_kwh * appliance.days_per_month
        ranked.append((appliance, monthly_kwh))
    ranked.sort(key=lambda item: item[1], reverse=True)
    recommendations = []
    if not ranked:
        return [{
            "title": "Add your appliances",
            "description": "Add appliance wattage and typical daily usage to calculate estimated energy consumption and identify potential savings.",
            "estimated_monthly_saving_kwh": 0,
            "estimated_monthly_saving_cost": 0,
            "basis": "No appliance records available.",
        }]
    top_appliance, top_monthly = ranked[0]
    if top_monthly > 0:
        reduced_hours = min(1.0, top_appliance.hours_per_day)
        saving_kwh = top_appliance.rated_power_w * reduced_hours * top_appliance.quantity * top_appliance.days_per_month / 1000
        recommendations.append({
            "title": f"Review usage of {top_appliance.name}",
            "description": f"It is currently your highest estimated appliance consumer at {top_monthly:.1f} kWh/month. Reducing its use by {reduced_hours:g} hour(s) on usage days could lower estimated consumption.",
            "estimated_monthly_saving_kwh": round(saving_kwh, 2),
            "estimated_monthly_saving_cost": round(saving_kwh * tariff, 2),
            "basis": "Calculated from entered rated power, quantity, usage hours and days per month; not measured appliance telemetry.",
        })
    high_usage = [a for a, monthly in ranked if a.hours_per_day >= 8 and monthly > 0]
    if high_usage:
        names = ", ".join(a.name for a in high_usage[:3])
        recommendations.append({
            "title": "Review long daily operating hours",
            "description": f"These appliances are recorded as running at least 8 hours per day: {names}. Check whether their operating schedule can be reduced without affecting comfort or safety.",
            "estimated_monthly_saving_kwh": 0,
            "estimated_monthly_saving_cost": 0,
            "basis": "Usage-pattern observation; no savings amount is assumed.",
        })
    return recommendations
