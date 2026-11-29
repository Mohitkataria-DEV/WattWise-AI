
import calendar
from datetime import datetime, date, time

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
)
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import DEFAULT_HOUSEHOLD_ID, MAX_IMPORT_BYTES
from app.core.database import get_db
from app.models.entities import MeterReading
from app.schemas.common import (
    ManualDailyReadingCreate,
    ManualHourlyReadingCreate,
    MonthlyReadingsSave,
    ReadingOut,
)
from app.services.import_service import ImportValidationError, import_meter_csv


router = APIRouter(prefix="/readings", tags=["Meter data"])


@router.get("", response_model=list[ReadingOut])
def list_readings(
    interval_type: str = Query(
        "daily",
        pattern="^(daily|hourly|half_hourly)$",
    ),
    limit: int = Query(30, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    stmt = (
        select(MeterReading)
        .where(
            MeterReading.household_id == DEFAULT_HOUSEHOLD_ID,
            MeterReading.interval_type == interval_type,
        )
        .order_by(MeterReading.reading_time.desc())
        .limit(limit)
    )

    rows = db.execute(stmt).scalars().all()
    return list(reversed(rows))


@router.get("/month", response_model=list[ReadingOut])
def get_monthly_readings(
    year: int = Query(..., ge=2000, le=2100),
    month: int = Query(..., ge=1, le=12),
    db: Session = Depends(get_db),
):
    start_date = datetime(year, month, 1)

    if month == 12:
        end_date = datetime(year + 1, 1, 1)
    else:
        end_date = datetime(year, month + 1, 1)

    stmt = (
        select(MeterReading)
        .where(
            MeterReading.household_id == DEFAULT_HOUSEHOLD_ID,
            MeterReading.interval_type == "daily",
            MeterReading.reading_time >= start_date,
            MeterReading.reading_time < end_date,
        )
        .order_by(MeterReading.reading_time.asc())
    )

    return db.execute(stmt).scalars().all()


@router.post("/monthly")
def save_monthly_readings(
    payload: MonthlyReadingsSave,
    db: Session = Depends(get_db),
):
    today = date.today()
    seen_dates = set()
    saved_count = 0
    updated_count = 0

    try:
        for item in payload.readings:
            reading_date = item.reading_date

            if reading_date > today:
                raise HTTPException(
                    status_code=422,
                    detail=f"Future reading date is not allowed: {reading_date}",
                )

            if reading_date in seen_dates:
                raise HTTPException(
                    status_code=422,
                    detail=f"Duplicate date in request: {reading_date}",
                )

            seen_dates.add(reading_date)

            reading_time = datetime.combine(reading_date, time.min)

            existing = db.execute(
                select(MeterReading).where(
                    MeterReading.household_id == DEFAULT_HOUSEHOLD_ID,
                    MeterReading.reading_time == reading_time,
                    MeterReading.interval_type == "daily",
                )
            ).scalar_one_or_none()

            if existing:
                existing.consumption_kwh = item.consumption_kwh
                existing.source = "Manual PSPCL entry"
                updated_count += 1
            else:
                reading = MeterReading(
                    household_id=DEFAULT_HOUSEHOLD_ID,
                    reading_time=reading_time,
                    interval_type="daily",
                    consumption_kwh=item.consumption_kwh,
                    source="Manual PSPCL entry",
                )
                db.add(reading)
                saved_count += 1

        db.commit()

    except HTTPException:
        db.rollback()
        raise
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A reading already exists for one of these dates. Please refresh and try again.",
        ) from exc
    except Exception:
        db.rollback()
        raise

    return {
        "message": "Monthly readings saved successfully.",
        "new_readings": saved_count,
        "updated_readings": updated_count,
        "total_processed": saved_count + updated_count,
    }


@router.post("/import")
async def upload_readings(
    file: UploadFile = File(...),
    interval_type: str = Form(...),
    external_household_id: str | None = Form(default=None),
    replace_existing: bool = Form(default=True),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a .csv file.",
        )

    content = await file.read()

    if len(content) > MAX_IMPORT_BYTES:
        raise HTTPException(
            status_code=413,
            detail=(
                f"File exceeds the "
                f"{MAX_IMPORT_BYTES // (1024 * 1024)} MB upload limit."
            ),
        )

    try:
        return import_meter_csv(
            db=db,
            content=content,
            filename=file.filename,
            interval_type=interval_type,
            external_household_id=external_household_id or None,
            replace_existing=replace_existing,
        )
    except ImportValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Import failed: {exc}",
        ) from exc


@router.delete("")
def clear_readings(
    interval_type: str = Query(
        ...,
        pattern="^(daily|hourly|half_hourly)$",
    ),
    db: Session = Depends(get_db),
):
    rows = db.execute(
        select(MeterReading).where(
            MeterReading.household_id == DEFAULT_HOUSEHOLD_ID,
            MeterReading.interval_type == interval_type,
        )
    ).scalars().all()

    count = len(rows)

    for row in rows:
        db.delete(row)

    db.commit()

    return {
        "message": f"Deleted {count} {interval_type} readings."
    }


def save_manual_reading(
    db: Session,
    reading_time: datetime,
    interval_type: str,
    consumption_kwh: float,
    source: str,
    success_message: str,
):
    existing = db.execute(
        select(MeterReading).where(
            MeterReading.household_id == DEFAULT_HOUSEHOLD_ID,
            MeterReading.reading_time == reading_time,
            MeterReading.interval_type == interval_type,
        )
    ).scalar_one_or_none()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="A reading already exists for this time.",
        )

    reading = MeterReading(
        household_id=DEFAULT_HOUSEHOLD_ID,
        reading_time=reading_time,
        interval_type=interval_type,
        consumption_kwh=consumption_kwh,
        source=source,
    )

    db.add(reading)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A reading already exists for this time.",
        ) from exc

    db.refresh(reading)

    return {
        "message": success_message,
        "reading": ReadingOut.model_validate(reading),
    }


@router.post("/manual")
def add_manual_daily_reading(
    payload: ManualDailyReadingCreate,
    db: Session = Depends(get_db),
):
    today = datetime.now().date()

    if payload.reading_date > today:
        raise HTTPException(
            status_code=422,
            detail="Future daily readings are not allowed.",
        )

    reading_time = datetime.combine(
        payload.reading_date,
        time.min,
    )

    return save_manual_reading(
        db=db,
        reading_time=reading_time,
        interval_type="daily",
        consumption_kwh=payload.consumption_kwh,
        source="Manual PSPCL entry",
        success_message="Daily reading saved successfully.",
    )


@router.post("/manual/hourly")
def add_manual_hourly_reading(
    payload: ManualHourlyReadingCreate,
    db: Session = Depends(get_db),
):
    reading_time = datetime.combine(
        payload.reading_date,
        time(hour=payload.hour),
    )

    if reading_time > datetime.now():
        raise HTTPException(
            status_code=422,
            detail="Future hourly readings are not allowed.",
        )

    return save_manual_reading(
        db=db,
        reading_time=reading_time,
        interval_type="hourly",
        consumption_kwh=payload.consumption_kwh,
        source="Manual PSPCL hourly entry",
        success_message="Hourly reading saved successfully.",
    )
