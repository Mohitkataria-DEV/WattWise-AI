from pathlib import Path
import os
from dotenv import load_dotenv

load_dotenv()

BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_DIR = BACKEND_DIR.parent
MODELS_DIR = BACKEND_DIR / "models"
DATA_DIR = BACKEND_DIR / "data"

DATABASE_URL = os.getenv("WATTWISE_DATABASE_URL", f"sqlite:///{(BACKEND_DIR / 'wattwise.db').as_posix()}")
API_CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("WATTWISE_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if origin.strip()
]
DEFAULT_HOUSEHOLD_ID = os.getenv("WATTWISE_DEFAULT_HOUSEHOLD_ID", "default-home")
DEFAULT_HOUSEHOLD_NAME = os.getenv("WATTWISE_DEFAULT_HOUSEHOLD_NAME", "My Household")
DEFAULT_TARIFF = float(os.getenv("WATTWISE_DEFAULT_TARIFF", "8.0"))
DEFAULT_CURRENCY = os.getenv("WATTWISE_DEFAULT_CURRENCY", "INR")
MAX_IMPORT_BYTES = int(os.getenv("WATTWISE_MAX_IMPORT_BYTES", str(30 * 1024 * 1024)))
MAX_IMPORT_ROWS = int(os.getenv("WATTWISE_MAX_IMPORT_ROWS", "200000"))
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
GEMINI_EMBEDDING_MODEL = os.getenv("GEMINI_EMBEDDING_MODEL", "gemini-embedding-001")
