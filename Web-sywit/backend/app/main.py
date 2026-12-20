from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect, text

from .config import (
    APP_NAME,
    CORS_ORIGINS,
    FRONTEND_DIST_DIR,
    SECURITY_MODE,
    SESSION_IDLE_TIMEOUT_MIN,
    STORAGE_DRIVER,
)
from .database import Base, SessionLocal, engine
from .routers import account, audit, auth, dashboard, files, notifications, reports, search, users
from .seed import seed_database


def _ensure_user_mfa_columns() -> None:
    """Safely add Opsi B MFA and ISO 27001 columns to existing SQLite/PostgreSQL databases."""
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    with engine.begin() as conn:
        if "users" in tables:
            cols = {c["name"] for c in inspector.get_columns("users")}
            if "mfa_enrolled" not in cols:
                # Existing users keep enrolled=TRUE so already-paired Authenticators stay locked & working
                conn.execute(text("ALTER TABLE users ADD COLUMN mfa_enrolled BOOLEAN NOT NULL DEFAULT TRUE"))
            if "last_totp_step" not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN last_totp_step BIGINT"))
        if "files" in tables:
            fcols = {c["name"] for c in inspector.get_columns("files")}
            if "sha256_hash" not in fcols:
                conn.execute(text("ALTER TABLE files ADD COLUMN sha256_hash VARCHAR(64)"))


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    _ensure_user_mfa_columns()
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(title=APP_NAME, lifespan=lifespan)


@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    # ISO/IEC 27001:2022 A.8.20 / A.8.26 — Application-layer defensive headers
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    if SECURITY_MODE == "secure":
        response.headers.setdefault(
            "Content-Security-Policy",
            "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; script-src 'self'; frame-ancestors 'self';",
        )
    return response


app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(search.router)
app.include_router(files.router)
app.include_router(users.router)
app.include_router(reports.router)
app.include_router(notifications.router)
app.include_router(account.router)
app.include_router(audit.router)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "app": APP_NAME,
        "security_mode": SECURITY_MODE,
        "storage_driver": STORAGE_DRIVER,
        "idle_timeout_min": SESSION_IDLE_TIMEOUT_MIN,
    }


# Serve built React SPA when present (Docker / single-container deployment)
if FRONTEND_DIST_DIR.exists():
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = FRONTEND_DIST_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        index_file = FRONTEND_DIST_DIR / "index.html"
        return FileResponse(str(index_file))
