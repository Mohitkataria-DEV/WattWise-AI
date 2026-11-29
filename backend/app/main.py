from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.router import api_router
from app.core.config import API_CORS_ORIGINS, MODELS_DIR
from app.core.database import Base, SessionLocal, engine
from app.models import Appliance, Household, HouseholdSettings, ImportJob, MeterReading
from app.services.household_service import ensure_default_household

@asynccontextmanager
async def lifespan(app: FastAPI):
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        ensure_default_household(db)
    finally:
        db.close()
    yield

app = FastAPI(
    title="WattWise AI API",
    description="Household energy analytics, meter data management, appliance estimates and forecasting.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=API_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

app.include_router(api_router)

@app.get("/")
def root():
    return {"service": "WattWise AI API", "docs": "/docs", "health": "/api/health"}
