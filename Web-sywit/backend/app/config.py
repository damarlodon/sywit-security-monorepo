import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent

load_dotenv(PROJECT_ROOT / ".env")
load_dotenv(BASE_DIR / ".env")

APP_NAME = "Sywit — Portal Keuangan & Data Internal"
SECURITY_MODE = os.getenv("SECURITY_MODE", "vulnerable").strip().lower()
if SECURITY_MODE not in ("vulnerable", "secure"):
    SECURITY_MODE = "vulnerable"

STORAGE_DRIVER = os.getenv("STORAGE_DRIVER", "local").strip().lower()
LOCAL_UPLOAD_DIR = Path(os.getenv("LOCAL_UPLOAD_DIR", str(PROJECT_ROOT / "uploads")))
LOCAL_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

AZURE_STORAGE_CONNECTION_STRING = os.getenv("AZURE_STORAGE_CONNECTION_STRING", "")
AZURE_STORAGE_CONTAINER = os.getenv("AZURE_STORAGE_CONTAINER", "sywit-files")

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{PROJECT_ROOT / 'sywit.db'}")

JWT_SECRET = os.getenv("JWT_SECRET", "sywit-dev-secret-key-change-in-production-2026")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = int(os.getenv("JWT_EXPIRE_HOURS", "12"))
COOKIE_NAME = "sywit_session"
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").strip().lower() in ("1", "true", "yes")

# Brute-force & replay protection (active when SECURITY_MODE=secure)
LOGIN_MAX_ATTEMPTS = int(os.getenv("LOGIN_MAX_ATTEMPTS", "5"))
LOGIN_LOCK_WINDOW_SEC = int(os.getenv("LOGIN_LOCK_WINDOW_SEC", "300"))
MFA_MAX_ATTEMPTS = int(os.getenv("MFA_MAX_ATTEMPTS", "5"))
SESSION_IDLE_TIMEOUT_MIN = int(os.getenv("SESSION_IDLE_TIMEOUT_MIN", "15"))

MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB in secure mode
ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png", ".xlsx", ".docx", ".csv"}

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000",
    ).split(",")
    if origin.strip()
]

# Simple rate limit for /api/reports/generate in secure mode (requests per window)
REPORT_RATE_LIMIT_MAX = int(os.getenv("REPORT_RATE_LIMIT_MAX", "5"))
REPORT_RATE_LIMIT_WINDOW_SEC = int(os.getenv("REPORT_RATE_LIMIT_WINDOW_SEC", "60"))

FRONTEND_DIST_DIR = PROJECT_ROOT / "frontend" / "dist"
