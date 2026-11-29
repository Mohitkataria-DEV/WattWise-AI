from sqlalchemy.orm import Session
from app.core.config import DEFAULT_CURRENCY, DEFAULT_HOUSEHOLD_ID, DEFAULT_HOUSEHOLD_NAME, DEFAULT_TARIFF
from app.models.entities import Household, HouseholdSettings


def ensure_default_household(db: Session) -> None:
    household = db.get(Household, DEFAULT_HOUSEHOLD_ID)
    if household is None:
        db.add(Household(id=DEFAULT_HOUSEHOLD_ID, name=DEFAULT_HOUSEHOLD_NAME))
    settings = db.get(HouseholdSettings, DEFAULT_HOUSEHOLD_ID)
    if settings is None:
        db.add(HouseholdSettings(
            household_id=DEFAULT_HOUSEHOLD_ID,
            tariff_rate=DEFAULT_TARIFF,
            currency=DEFAULT_CURRENCY,
        ))
    db.commit()
