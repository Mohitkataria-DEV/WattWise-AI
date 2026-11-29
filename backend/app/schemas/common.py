
from datetime import datetime, date
from pydantic import BaseModel, ConfigDict, Field


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Message(BaseModel):
    message: str


class ReadingOut(ORMModel):
    id: int
    reading_time: datetime
    interval_type: str
    consumption_kwh: float
    source: str


class ApplianceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    category: str = Field(default="Other", max_length=80)
    rated_power_w: float = Field(gt=0, le=100000)
    hours_per_day: float = Field(ge=0, le=24)
    days_per_month: float = Field(default=30, ge=0, le=31)
    quantity: int = Field(default=1, ge=1, le=100)
    notes: str | None = Field(default=None, max_length=500)


class ApplianceUpdate(ApplianceCreate):
    is_active: bool = True


class ApplianceOut(ORMModel):
    id: int
    name: str
    category: str
    rated_power_w: float
    hours_per_day: float
    days_per_month: float
    quantity: int
    is_active: bool
    notes: str | None
    estimated_daily_kwh: float
    estimated_monthly_kwh: float
    estimated_monthly_cost: float


class SettingsUpdate(BaseModel):
    tariff_rate: float = Field(gt=0, le=10000)
    currency: str = Field(default="INR", min_length=3, max_length=8)
    monthly_limit_kwh: float | None = Field(default=None, gt=0, le=100000)


class SettingsOut(BaseModel):
    household_id: str
    tariff_rate: float
    currency: str
    monthly_limit_kwh: float


class ForecastPoint(BaseModel):
    timestamp: datetime
    predicted_kwh: float


class ForecastOut(BaseModel):
    interval_type: str
    horizon: int
    model_name: str
    strategy: str
    points: list[ForecastPoint]
    note: str


class DashboardSummary(BaseModel):
    household_id: str
    household_name: str
    daily_readings: int
    half_hourly_readings: int
    latest_daily_kwh: float | None
    latest_daily_date: datetime | None
    last_30_days_kwh: float | None
    appliance_count: int
    estimated_monthly_appliance_kwh: float
    estimated_monthly_appliance_cost: float
    currency: str
    tariff_rate: float
    data_available: bool


class ManualDailyReadingCreate(BaseModel):
    reading_date: date
    consumption_kwh: float = Field(ge=0, le=10000)


class ManualHourlyReadingCreate(BaseModel):
    reading_date: date
    hour: int = Field(ge=0, le=23)
    consumption_kwh: float = Field(ge=0, le=10000)

class ManualDailyForecastRequest(BaseModel):
    target_date: date
    lag_1: float = Field(ge=0, le=10000)
    lag_7: float = Field(ge=0, le=10000)
    lag_14: float = Field(ge=0, le=10000)

class MonthlyReadingItem(BaseModel):
    reading_date: date
    consumption_kwh: float = Field(ge=0, le=10000)


class MonthlyReadingsSave(BaseModel):
    readings: list[MonthlyReadingItem] = Field(min_length=1, max_length=31)