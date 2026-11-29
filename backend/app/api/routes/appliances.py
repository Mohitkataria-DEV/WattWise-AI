from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import DEFAULT_HOUSEHOLD_ID
from app.core.database import get_db
from app.models.entities import Appliance
from app.schemas.common import ApplianceCreate, ApplianceOut, ApplianceUpdate
from app.services.appliance_service import appliance_estimates, get_tariff

router = APIRouter(prefix="/appliances", tags=["Appliances"])

@router.get("", response_model=list[ApplianceOut])
def list_appliances(db: Session = Depends(get_db)):
    tariff, _ = get_tariff(db)
    items = db.execute(select(Appliance).where(
        Appliance.household_id == DEFAULT_HOUSEHOLD_ID
    ).order_by(Appliance.created_at.desc())).scalars().all()
    return [appliance_estimates(item, tariff) for item in items]

@router.post("", response_model=ApplianceOut, status_code=status.HTTP_201_CREATED)
def create_appliance(payload: ApplianceCreate, db: Session = Depends(get_db)):
    item = Appliance(household_id=DEFAULT_HOUSEHOLD_ID, **payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    tariff, _ = get_tariff(db)
    return appliance_estimates(item, tariff)

@router.put("/{appliance_id}", response_model=ApplianceOut)
def update_appliance(appliance_id: int, payload: ApplianceUpdate, db: Session = Depends(get_db)):
    item = db.get(Appliance, appliance_id)
    if item is None or item.household_id != DEFAULT_HOUSEHOLD_ID:
        raise HTTPException(status_code=404, detail="Appliance not found.")
    for key, value in payload.model_dump().items():
        setattr(item, key, value)
    db.commit()
    db.refresh(item)
    tariff, _ = get_tariff(db)
    return appliance_estimates(item, tariff)

@router.delete("/{appliance_id}")
def delete_appliance(appliance_id: int, db: Session = Depends(get_db)):
    item = db.get(Appliance, appliance_id)
    if item is None or item.household_id != DEFAULT_HOUSEHOLD_ID:
        raise HTTPException(status_code=404, detail="Appliance not found.")
    db.delete(item)
    db.commit()
    return {"message": "Appliance deleted successfully."}
