from contextlib import asynccontextmanager
import time

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.config import settings
from app.database import Base, engine, get_db
from app.routers import customers, orders, products
from app import schemas, crud


def wait_for_db(retries: int = 15, delay: int = 2):
    """Synchronously wait for PostgreSQL to be ready before starting the app."""
    for attempt in range(retries):
        try:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            print("✅ Database connection established.", flush=True)
            return
        except OperationalError as e:
            print(f"⏳ DB not ready (attempt {attempt + 1}/{retries}). Retrying in {delay}s... ({e})", flush=True)
            time.sleep(delay)
    raise RuntimeError("❌ Could not connect to database after multiple attempts.")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """FastAPI lifespan: runs startup logic before serving, teardown after."""
    # ── Startup ──────────────────────────────────────────────────────────────
    print("🚀 Starting up InventoryOS...", flush=True)
    wait_for_db()
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created/verified.", flush=True)
    yield
    # ── Shutdown ─────────────────────────────────────────────────────────────
    print("🛑 Shutting down InventoryOS.", flush=True)


app = FastAPI(
    title=settings.APP_NAME,
    description="A production-ready Inventory & Order Management System API built with FastAPI.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS middleware — allows all origins; restrict via env variable in production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register feature routers
app.include_router(products.router)
app.include_router(customers.router)
app.include_router(orders.router)


@app.get("/", tags=["Health"])
def root():
    """Root endpoint — health check."""
    return {"status": "ok", "message": f"Welcome to {settings.APP_NAME}"}


@app.get("/health", tags=["Health"])
def health_check():
    """Health check endpoint for Docker and deployment probes."""
    return {"status": "healthy", "service": settings.APP_NAME}


@app.get("/stats", response_model=schemas.DashboardStats, tags=["Dashboard"])
def get_stats(db: Session = Depends(get_db)):
    """
    Get dashboard summary statistics:
    - Total products, customers, orders
    - List of low-stock products (quantity_in_stock <= 5)
    """
    return crud.get_dashboard_stats(db)
