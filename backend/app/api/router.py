from fastapi import APIRouter
from app.api.routes import appliances, assistant, dashboard, forecast, health, households, readings, recommendations, settings

api_router = APIRouter(prefix="/api")
api_router.include_router(health.router)
api_router.include_router(households.router)
api_router.include_router(dashboard.router)
api_router.include_router(readings.router)
api_router.include_router(appliances.router)
api_router.include_router(settings.router)
api_router.include_router(forecast.router)
api_router.include_router(recommendations.router)
api_router.include_router(assistant.router)
