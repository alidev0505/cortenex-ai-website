import asyncio
from contextlib import suppress
from fastapi import FastAPI, APIRouter, Query, Response, Request, HTTPException, BackgroundTasks, status
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone

from admin_db import admin_db
from rate_limit import public_form_limiter
from email_service import send_enquiry_notification

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ.get('MONGO_URL')
client = AsyncIOMotorClient(mongo_url) if mongo_url else None
db = client[os.environ.get('DB_NAME', 'cortenex_ai')] if client else None

INDEXES: dict[str, list[IndexModel]] = {
    "enquiries": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("created_at", DESCENDING)], name="created_at_desc"),
    ],
    "newsletter": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("email", ASCENDING)], name="email", unique=True),
    ],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logging.getLogger(__name__).error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response


app = FastAPI(title="Cortenex AI Backend API")
app.add_middleware(SecurityHeadersMiddleware)

api_router = APIRouter(prefix="/api")


@app.get("/healthz")
@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "cortenex-ai-backend",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


class EnquiryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    company: Optional[str] = Field(default=None, max_length=160)
    need: Optional[str] = Field(default="Not sure yet", max_length=120)
    budget: Optional[str] = Field(default=None, max_length=80)
    message: str = Field(min_length=1, max_length=4000)
    website: Optional[str] = Field(default="", max_length=200)  # Honeypot field


class Enquiry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    company: Optional[str] = None
    need: Optional[str] = None
    budget: Optional[str] = None
    message: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class NewsletterCreate(BaseModel):
    email: EmailStr
    website: Optional[str] = Field(default="", max_length=200)  # Honeypot field


@api_router.get("/")
async def root():
    return {"message": "Cortenex AI API"}


@api_router.post("/contact", response_model=Enquiry, status_code=201)
async def create_enquiry(request: Request, payload: EnquiryCreate, background_tasks: BackgroundTasks):
    public_form_limiter.check(request, scope="contact")
    if (payload.website or "").strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid submission.")
    clean_data = payload.model_dump(exclude={"website"})
    enquiry = Enquiry(**clean_data)
    doc = enquiry.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    if getattr(admin_db, "use_mongo", False) and getattr(admin_db, "mongo_db", None) is not None:
        try:
            await asyncio.wait_for(db.enquiries.insert_one(doc), timeout=1.5)
        except Exception:
            pass
    await admin_db.save_enquiry(doc)
    background_tasks.add_task(send_enquiry_notification, doc.copy())
    return enquiry


@api_router.get("/contact", response_model=List[Enquiry])
async def list_enquiries(limit: int = Query(50, ge=1, le=200)):
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Access to enquiry list requires admin authentication via /api/admin/enquiries."
    )


@api_router.post("/newsletter", status_code=201)
async def subscribe(request: Request, payload: NewsletterCreate):
    public_form_limiter.check(request, scope="newsletter")
    if (payload.website or "").strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid submission.")
    if getattr(admin_db, "use_mongo", False) and getattr(admin_db, "mongo_db", None) is not None:
        try:
            existing = await asyncio.wait_for(db.newsletter.find_one({"email": payload.email}, {"_id": 0}), timeout=1.5)
            if existing:
                return {"status": "already_subscribed"}
            await asyncio.wait_for(db.newsletter.insert_one({
                "id": str(uuid.uuid4()),
                "email": payload.email,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }), timeout=1.5)
            return {"status": "subscribed"}
        except Exception:
            pass
    return await admin_db.save_newsletter(payload.email)


# Register Admin, Growth, and Public routes
try:
    from routers.admin_routes import router as admin_router
    from routers.public_routes import router as public_router
    from routers.growth_routes import router as growth_router
    api_router.include_router(admin_router)
    api_router.include_router(growth_router)
    api_router.include_router(public_router)
except Exception as e:
    logging.getLogger(__name__).warning("Router registration failed: %s", e)

app.include_router(api_router)


@app.get("/sitemap.xml")
async def root_sitemap():
    from routers.public_routes import get_public_sitemap
    return await get_public_sitemap()


@app.get("/llms.txt")
async def root_llms_txt():
    from routers.growth_routes import build_llms_txt_content
    content = await build_llms_txt_content()
    return Response(content=content, media_type="text/plain; charset=utf-8")


@app.get("/robots.txt")
async def root_robots():
    geo = await admin_db.get_geo_config()
    crawlers = geo.get("crawlers", {})
    lines = [
        "User-agent: *",
        "Allow: /",
        "Disallow: /admin",
        "Disallow: /admin/",
        "",
    ]
    for bot, rule in crawlers.items():
        if rule == "disallow":
            lines.extend([f"User-agent: {bot}", "Disallow: /", ""])
        else:
            lines.extend([f"User-agent: {bot}", "Allow: /", "Disallow: /admin", "Disallow: /admin/", ""])
    lines.append("Sitemap: https://cortenexai.com/sitemap.xml")
    return Response(content="\n".join(lines) + "\n", media_type="text/plain")


raw_origins = os.environ.get('CORS_ORIGINS', '')
if raw_origins and raw_origins.strip() != '*':
    cors_origins = [o.strip() for o in raw_origins.split(',') if o.strip()]
elif raw_origins.strip() == '*':
    cors_origins = ['*']
else:
    cors_origins = [
        'https://cortenexai.com',
        'https://www.cortenexai.com',
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://localhost:8000',
        'http://127.0.0.1:8000',
    ]

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def start_services():
    if client is not None:
        try:
            await asyncio.wait_for(client.admin.command('ping'), timeout=1.0)
            app.state.index_task = asyncio.create_task(ensure_indexes())
            await admin_db.init_mongo(client, db)
        except Exception:
            admin_db.use_mongo = False
            app.state.index_task = None
            logger.info("MongoDB port 27017 offline.")
    else:
        admin_db.use_mongo = False
        app.state.index_task = None

    db_url = os.environ.get("DATABASE_URL")
    storage_backend = os.environ.get("STORAGE_BACKEND", "json").strip().lower()
    if db_url and storage_backend == "postgres":
        try:
            await admin_db.init_postgres(db_url)
            logger.info("PostgreSQL storage engine initialized successfully.")
        except Exception as e:
            logger.critical(f"FATAL: PostgreSQL failed to connect on startup: {e}")
            raise RuntimeError(f"Database connection failed: {e}")
    else:
        logger.info(f"Active CMS storage backend: {admin_db.storage_mode.upper()} mode")


@app.on_event("shutdown")
async def shutdown_services():
    if getattr(app.state, "index_task", None):
        app.state.index_task.cancel()
        with suppress(asyncio.CancelledError):
            await app.state.index_task
    if client is not None:
        client.close()
    await admin_db.close_postgres()
