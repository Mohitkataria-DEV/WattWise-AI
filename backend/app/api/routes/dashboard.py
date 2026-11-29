
import calendar
from datetime import datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session
from fastapi import APIRouter, Depends

from app.core.config import DEFAULT_HOUSEHOLD_ID
from app.core.database import get_db
from app.models.entities import (
    Appliance, Household, HouseholdSettings, MeterReading
)
from app.services.appliance_service import get_tariff

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary")
def dashboard_summary(db: Session = Depends(get_db)):
    household = db.get(Household, DEFAULT_HOUSEHOLD_ID)
    settings = db.get(HouseholdSettings, DEFAULT_HOUSEHOLD_ID)

    tariff, currency = get_tariff(db)
    monthly_limit = settings.monthly_limit_kwh if settings else 300.0

    now = datetime.now()
    month_start = datetime(now.year, now.month, 1)

    if now.month == 12:
        next_month = datetime(now.year + 1, 1, 1)
    else:
        next_month = datetime(now.year, now.month + 1, 1)

    days_in_month = calendar.monthrange(now.year, now.month)[1]
    days_remaining = days_in_month - now.day + 1

    daily_count = db.scalar(
        select(func.count(MeterReading.id)).where(
            MeterReading.household_id == DEFAULT_HOUSEHOLD_ID,
            MeterReading.interval_type == "daily",
        )
    ) or 0

    hh_count = db.scalar(
        select(func.count(MeterReading.id)).where(
            MeterReading.household_id == DEFAULT_HOUSEHOLD_ID,
            MeterReading.interval_type == "half_hourly",
        )
    ) or 0

    latest = db.execute(
        select(MeterReading).where(
            MeterReading.household_id == DEFAULT_HOUSEHOLD_ID,
            MeterReading.interval_type == "daily",
        ).order_by(MeterReading.reading_time.desc()).limit(1)
    ).scalars().first()

    last_30 = None

    if latest:
        start = latest.reading_time - timedelta(days=29)
        last_30 = db.scalar(
            select(func.sum(MeterReading.consumption_kwh)).where(
                MeterReading.household_id == DEFAULT_HOUSEHOLD_ID,
                MeterReading.interval_type == "daily",
                MeterReading.reading_time >= start,
                MeterReading.reading_time <= latest.reading_time,
            )
        )

    # Current month's actual daily meter consumption.
    monthly_consumption = db.scalar(
        select(func.sum(MeterReading.consumption_kwh)).where(
            MeterReading.household_id == DEFAULT_HOUSEHOLD_ID,
            MeterReading.interval_type == "daily",
            MeterReading.reading_time >= month_start,
            MeterReading.reading_time < next_month,
        )
    ) or 0.0

    monthly_consumption = float(monthly_consumption)

    remaining_kwh = max(monthly_limit - monthly_consumption, 0.0)

    daily_budget = (
        remaining_kwh / days_remaining
        if days_remaining > 0 else 0.0
    )

    # Today's consumption using daily readings only.
    today_start = datetime(now.year, now.month, now.day)
    tomorrow_start = today_start + timedelta(days=1)

    today_consumption = db.scalar(
        select(func.sum(MeterReading.consumption_kwh)).where(
            MeterReading.household_id == DEFAULT_HOUSEHOLD_ID,
            MeterReading.interval_type == "daily",
            MeterReading.reading_time >= today_start,
            MeterReading.reading_time < tomorrow_start,
        )
    )

    today_consumption = float(today_consumption or 0.0)

    # Reconstruct today's allowance before today's usage was deducted.
    daily_target = (
        (remaining_kwh + today_consumption) / days_remaining
        if days_remaining > 0 else 0.0
    )

    if today_consumption == 0:
        daily_alert_status = "no_data"
    elif monthly_consumption >= monthly_limit:
        daily_alert_status = "monthly_budget_exceeded"
    elif today_consumption >= daily_target:
        daily_alert_status = "limit_reached"
    else:
        daily_alert_status = "within_limit"

    budget_percent = (
        monthly_consumption / monthly_limit * 100
        if monthly_limit > 0 else 0.0
    )

    # Estimated current electricity bill.
    estimated_current_bill = monthly_consumption * float(tariff)

    appliances = db.execute(
        select(Appliance).where(
            Appliance.household_id == DEFAULT_HOUSEHOLD_ID,
            Appliance.is_active.is_(True),
        )
    ).scalars().all()

    estimated_appliance_monthly_kwh = sum(
        a.rated_power_w * a.hours_per_day *
        a.days_per_month * a.quantity / 1000
        for a in appliances
    )

    return {
        "household_id": DEFAULT_HOUSEHOLD_ID,
        "household_name": household.name if household else "My Household",

        "daily_readings": int(daily_count),
        "half_hourly_readings": int(hh_count),

        "latest_daily_kwh": round(latest.consumption_kwh, 3) if latest else None,
        "latest_daily_date": latest.reading_time if latest else None,
        "last_30_days_kwh": round(float(last_30), 3) if last_30 is not None else None,

        "monthly_limit_kwh": round(monthly_limit, 2),
        "current_month_kwh": round(monthly_consumption, 3),
        "remaining_monthly_kwh": round(remaining_kwh, 3),
        "daily_budget_kwh": round(daily_budget, 3),

        "today_consumption_kwh": round(today_consumption, 3),
        "daily_target_kwh": round(daily_target, 3),
        "daily_alert_status": daily_alert_status,
        "days_remaining": days_remaining,
        "monthly_budget_used_percent": round(budget_percent, 2),

        "appliance_count": len(appliances),
        "estimated_monthly_appliance_kwh": round(
            estimated_appliance_monthly_kwh, 3
        ),
        "estimated_monthly_appliance_cost": round(
            estimated_appliance_monthly_kwh * float(tariff), 2
        ),

        # Estimated electricity bill for current month.
        "estimated_current_bill": round(estimated_current_bill, 2),
        "estimated_energy_charges": round(estimated_current_bill, 2),
        "bill_calculation_note": (
            "Estimated energy charges only. Fixed charges, taxes, "
            "duties and other adjustments are excluded."
        ),

        "currency": currency,
        "tariff_rate": tariff,
        "data_available": daily_count > 0 or hh_count > 0,
    }
