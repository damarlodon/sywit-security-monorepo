from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .config import APP_NAME, CORS_ORIGINS, FRONTEND_DIST_DIR, SECURITY_MODE, STORAGE_DRIVER
from .database import Base, SessionLocal, engine
from .routers import account, auth, dashboard, files, notifications, reports, search, users
from .seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(title=APP_NAME, lifespan=lifespan)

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


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "app": APP_NAME,
        "security_mode": SECURITY_MODE,
        "storage_driver": STORAGE_DRIVER,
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
