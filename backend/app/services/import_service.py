from io import BytesIO
from pathlib import Path
import pandas as pd
from sqlalchemy import delete, select
from sqlalchemy.orm import Session
from app.core.config import DEFAULT_HOUSEHOLD_ID, MAX_IMPORT_ROWS
from app.models.entities import Household, ImportJob, MeterReading


class ImportValidationError(ValueError):
    pass


def import_meter_csv(
    db: Session,
    content: bytes,
    filename: str,
    interval_type: str,
    external_household_id: str | None = None,
    replace_existing: bool = True,
    household_id: str = DEFAULT_HOUSEHOLD_ID,
) -> dict:
    if interval_type not in {"daily", "half_hourly"}:
        raise ImportValidationError("interval_type must be 'daily' or 'half_hourly'.")
    try:
        frame = pd.read_csv(BytesIO(content), low_memory=False)
    except Exception as exc:
        raise ImportValidationError(f"Could not read CSV: {exc}") from exc
    if frame.empty:
        raise ImportValidationError("The CSV contains no data rows.")
    if len(frame) > MAX_IMPORT_ROWS:
        raise ImportValidationError(
            f"This import has {len(frame):,} rows. The current limit is {MAX_IMPORT_ROWS:,}. "
            "Export one household's history from Kaggle rather than uploading all household blocks."
        )

    if interval_type == "daily":
        time_column, energy_column = "day", "energy_sum"
    else:
        time_column, energy_column = "tstp", "energy(kWh/hh)"

    missing = [col for col in (time_column, energy_column) if col not in frame.columns]
    if missing:
        raise ImportValidationError(
            f"Missing required column(s): {', '.join(missing)}. "
            f"Expected '{time_column}' and '{energy_column}'."
        )

    if "LCLid" in frame.columns:
        ids = frame["LCLid"].dropna().astype(str).unique().tolist()
        if external_household_id:
            frame = frame[frame["LCLid"].astype(str) == external_household_id].copy()
            if frame.empty:
                raise ImportValidationError(f"No rows found for household ID {external_household_id!r}.")
        elif len(ids) == 1:
            external_household_id = ids[0]
        elif len(ids) > 1:
            raise ImportValidationError(
                "The CSV contains multiple LCLid values. Export one household or enter the household ID to import."
            )
    elif not external_household_id:
        external_household_id = "uploaded-household"

    household = db.get(Household, household_id)
    if household is None:
        raise ImportValidationError("The target household has not been initialised. Restart the API and try again.")
    if household.external_id and external_household_id and household.external_id != external_household_id:
        raise ImportValidationError(
            f"This workspace is already linked to source household {household.external_id!r}. "
            f"The uploaded file contains {external_household_id!r}. Import both daily and half-hourly data from the same source household."
        )
    if not household.external_id and external_household_id:
        household.external_id = external_household_id

    frame["_reading_time"] = pd.to_datetime(frame[time_column], errors="coerce")
    frame["_consumption"] = pd.to_numeric(frame[energy_column], errors="coerce")
    before = len(frame)
    frame = frame.dropna(subset=["_reading_time", "_consumption"])
    frame = frame[frame["_consumption"] >= 0]
    frame = frame.drop_duplicates(subset=["_reading_time"], keep="last")
    skipped = before - len(frame)
    if frame.empty:
        raise ImportValidationError("No valid, non-negative numeric meter readings were found.")

    first_reading = pd.Timestamp(frame["_reading_time"].min()).to_pydatetime()
    last_reading = pd.Timestamp(frame["_reading_time"].max()).to_pydatetime()

    existing_by_time = {}
    if replace_existing:
        db.execute(delete(MeterReading).where(
            MeterReading.household_id == household_id,
            MeterReading.interval_type == interval_type,
        ))
    else:
        existing_rows = db.execute(select(MeterReading).where(
            MeterReading.household_id == household_id,
            MeterReading.interval_type == interval_type,
        )).scalars().all()
        existing_by_time = {item.reading_time: item for item in existing_rows}

    rows = []
    for reading_time, consumption in zip(frame["_reading_time"], frame["_consumption"]):
        key = pd.Timestamp(reading_time).to_pydatetime()
        if key in existing_by_time:
            existing_by_time[key].consumption_kwh = float(consumption)
            existing_by_time[key].source = Path(filename).name[:80]
        else:
            rows.append(MeterReading(
                household_id=household_id,
                reading_time=key,
                interval_type=interval_type,
                consumption_kwh=float(consumption),
                source=Path(filename).name[:80],
                external_household_id=external_household_id,
            ))
    try:
        db.add_all(rows)
        db.flush()
        job = ImportJob(
            household_id=household_id,
            interval_type=interval_type,
            filename=Path(filename).name[:255],
            rows_imported=len(frame),
            rows_skipped=skipped,
        )
        db.add(job)
        db.commit()
    except Exception:
        db.rollback()
        raise

    return {
        "filename": Path(filename).name,
        "interval_type": interval_type,
        "external_household_id": external_household_id,
        "rows_imported": len(frame),
        "rows_skipped": skipped,
        "first_reading": first_reading.isoformat(),
        "last_reading": last_reading.isoformat(),
        "replaced_existing": replace_existing,
    }
