from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.services.recommendation_service import get_recommendations

router = APIRouter(prefix="/recommendations", tags=["Optimisation"])

@router.get("")
def recommendations(db: Session = Depends(get_db)):
    return get_recommendations(db)
