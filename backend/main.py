import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from database import Base, engine
import models
from routers import auth_router, citizen_router, officer_router, admin_router, chat_router

# Ensure uploads directory exists
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

app = FastAPI(
    title="Smart Governance Tri-Panel Platform API",
    description="Full-stack civic transparency system with Gemini AI service layer, Citizen, Officer, and Government panels, automated anomaly detection, and district health scoring.",
    version="2.1.0",
)

@app.on_event("startup")
def startup_event():
    # Ensure database schema is created
    Base.metadata.create_all(bind=engine)
    # Check if database has records; if fresh/empty on Render, seed initial dataset
    try:
        from database import SessionLocal
        db = SessionLocal()
        district_count = db.query(models.District).count()
        if district_count == 0:
            print("[*] Database is newly created. Automatically running initial seed...")
            import seed
            seed.seed_database()
        db.close()
    except Exception as e:
        print("[!] Auto-seed check notice:", e)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving for uploads (photos, evidence)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Mount API routers under /api/v1
app.include_router(auth_router.router)
app.include_router(citizen_router.router)
app.include_router(officer_router.router)
app.include_router(admin_router.router)
app.include_router(chat_router.router)


@app.get("/")
def root():
    return {
        "status": "online",
        "service": "Smart Governance Tri-Panel Platform with Gemini AI",
        "version": "2.1.0",
        "docs": "/docs",
        "panels": ["Citizen", "Officer", "Government"],
    }


@app.get("/api/v1/health")
def health_check():
    return {"status": "healthy", "timestamp": str(os.getenv("SERVER_START_TIME", "2026-08-17"))}
