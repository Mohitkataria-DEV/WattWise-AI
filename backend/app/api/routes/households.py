from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.config import DEFAULT_HOUSEHOLD_ID
from app.core.database import get_db
from app.models.entities import Household

router = APIRouter(prefix="/households", tags=["Households"])

@router.get("/current")
def current_household(db: Session = Depends(get_db)):
    household = db.get(Household, DEFAULT_HOUSEHOLD_ID)
    return {"id": household.id, "name": household.name, "external_id": household.external_id}
