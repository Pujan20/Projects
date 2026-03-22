from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, Query
from fastapi.responses import Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import asyncio
import resend
import requests
import io
from PIL import Image, ImageDraw, ImageFont

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Resend setup
resend.api_key = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
ADMIN_EMAILS = os.environ.get('ADMIN_EMAILS', '').split(',')

# Object Storage setup
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = "canteen-registry"
storage_key = None

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Object Storage Functions
def init_storage():
    """Initialize storage and get storage key"""
    global storage_key
    if storage_key:
        return storage_key
    try:
        resp = requests.post(
            f"{STORAGE_URL}/init",
            json={"emergent_key": EMERGENT_KEY},
            timeout=30
        )
        resp.raise_for_status()
        storage_key = resp.json()["storage_key"]
        logger.info("Storage initialized successfully")
        return storage_key
    except Exception as e:
        logger.error(f"Storage init failed: {e}")
        raise

def put_object(path: str, data: bytes, content_type: str) -> dict:
    """Upload file to object storage"""
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data,
        timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str) -> tuple:
    """Download file from object storage"""
    key = init_storage()
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key},
        timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# Models
class Entry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    uid: str
    date: str
    time: str
    photo_url: str
    storage_path: str
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class EntryResponse(BaseModel):
    id: str
    uid: str
    date: str
    time: str
    photo_url: str

class DailyCount(BaseModel):
    date: str
    count: int

class MonthlyCount(BaseModel):
    month: str
    daily_counts: List[DailyCount]
    total: int

# Helper Functions
async def generate_uid() -> str:
    """Generate unique UID in format U1001, U1002, etc."""
    # Get today's date
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    # Count entries for today
    count = await db.entries.count_documents({"date": today})
    
    # Generate UID
    uid = f"U{1001 + count}"
    return uid

def generate_coupon_html(uid: str, date: str, time: str, photo_url: str) -> str:
    """Generate HTML for email coupon"""
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{
                font-family: 'Manrope', Arial, sans-serif;
                margin: 0;
                padding: 20px;
                background-color: #F4F1DE;
            }}
            .coupon {{
                max-width: 600px;
                margin: 0 auto;
                background: white;
                border-radius: 16px;
                overflow: hidden;
                box-shadow: 0 4px 20px rgba(0,0,0,0.1);
            }}
            .header {{
                background: linear-gradient(135deg, #E07A5F 0%, #81B29A 100%);
                padding: 30px;
                text-align: center;
                color: white;
            }}
            .header h1 {{
                margin: 0;
                font-size: 28px;
                font-weight: bold;
            }}
            .content {{
                padding: 30px;
                text-align: center;
            }}
            .photo {{
                width: 200px;
                height: 200px;
                border-radius: 12px;
                margin: 20px auto;
                object-fit: cover;
                border: 4px solid #E07A5F;
            }}
            .info {{
                background: #F4F1DE;
                padding: 20px;
                border-radius: 12px;
                margin: 20px 0;
            }}
            .info-row {{
                display: flex;
                justify-content: space-between;
                padding: 10px 0;
                border-bottom: 1px solid #ddd;
            }}
            .info-row:last-child {{
                border-bottom: none;
            }}
            .label {{
                font-weight: 600;
                color: #3D405B;
            }}
            .value {{
                color: #E07A5F;
                font-weight: bold;
            }}
            .footer {{
                background: #3D405B;
                padding: 20px;
                text-align: center;
                color: white;
                font-size: 14px;
            }}
        </style>
    </head>
    <body>
        <div class="coupon">
            <div class="header">
                <h1>🍽️ CANTEEN LUNCH PASS</h1>
            </div>
            <div class="content">
                <img src="{photo_url}" alt="Entry Photo" class="photo">
                <div class="info">
                    <div class="info-row">
                        <span class="label">Entry ID:</span>
                        <span class="value">{uid}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Date:</span>
                        <span class="value">{date}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Time:</span>
                        <span class="value">{time}</span>
                    </div>
                </div>
            </div>
            <div class="footer">
                Canteen Registry System - Automated Entry
            </div>
        </div>
    </body>
    </html>
    """
    return html

async def send_coupon_email(uid: str, date: str, time: str, photo_url: str):
    """Send coupon email to admin emails - DISABLED (no domain configured)"""
    # Email functionality disabled - requires domain verification with Resend
    # To enable: 
    # 1. Purchase a domain (e.g., from Namecheap, GoDaddy, etc.)
    # 2. Verify domain at resend.com/domains
    # 3. Update SENDER_EMAIL in .env to use your domain
    # 4. Uncomment the code below
    
    logger.info(f"Email notifications disabled - Entry {uid} created successfully")
    return None
    
    # Uncomment below when domain is ready:
    # html_content = generate_coupon_html(uid, date, time, photo_url)
    # params = {
    #     "from": SENDER_EMAIL,
    #     "to": ADMIN_EMAILS,
    #     "subject": f"New Lunch Entry - {uid} - {date}",
    #     "html": html_content
    # }
    # try:
    #     email = await asyncio.to_thread(resend.Emails.send, params)
    #     logger.info(f"Email sent successfully for {uid}")
    #     return email
    # except Exception as e:
    #     logger.error(f"Failed to send email: {str(e)}")
    #     return None

# API Endpoints
@api_router.post("/entries", response_model=EntryResponse)
async def create_entry(file: UploadFile = File(...)):
    """
    Create new lunch entry with photo
    """
    try:
        # Generate UID
        uid = await generate_uid()
        
        # Get current date and time
        now = datetime.now(timezone.utc)
        date = now.strftime("%Y-%m-%d")
        time = now.strftime("%I:%M %p")
        
        # Read file data
        file_data = await file.read()
        
        # Create storage path
        ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
        storage_path = f"{APP_NAME}/{date}/{uid}.{ext}"
        
        # Upload to object storage
        result = put_object(storage_path, file_data, file.content_type or "image/jpeg")
        
        # Create photo URL for serving
        photo_url = f"{os.environ.get('BACKEND_URL', 'http://localhost:8001')}/api/files/{storage_path}"
        
        # Create entry document
        entry = Entry(
            uid=uid,
            date=date,
            time=time,
            photo_url=photo_url,
            storage_path=storage_path
        )
        
        # Save to MongoDB
        entry_dict = entry.model_dump()
        await db.entries.insert_one(entry_dict)
        
        # Send email notification in background
        asyncio.create_task(send_coupon_email(uid, date, time, photo_url))
        
        # Return response
        return EntryResponse(
            id=entry.id,
            uid=entry.uid,
            date=entry.date,
            time=entry.time,
            photo_url=entry.photo_url
        )
        
    except Exception as e:
        logger.error(f"Failed to create entry: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to create entry: {str(e)}")

@api_router.get("/entries", response_model=List[EntryResponse])
async def get_entries(date: Optional[str] = Query(None)):
    """
    Get entries, optionally filtered by date
    """
    try:
        query = {}
        if date:
            query["date"] = date
        
        entries = await db.entries.find(query, {"_id": 0}).sort("timestamp", -1).to_list(1000)
        
        return [
            EntryResponse(
                id=entry["id"],
                uid=entry["uid"],
                date=entry["date"],
                time=entry["time"],
                photo_url=entry["photo_url"]
            )
            for entry in entries
        ]
    except Exception as e:
        logger.error(f"Failed to get entries: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get entries: {str(e)}")

@api_router.get("/entries/daily-count")
async def get_daily_count(date: Optional[str] = Query(None)):
    """
    Get count of entries for a specific date (defaults to today)
    """
    try:
        if not date:
            date = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        
        count = await db.entries.count_documents({"date": date})
        
        return {"date": date, "count": count}
    except Exception as e:
        logger.error(f"Failed to get daily count: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/entries/monthly-summary", response_model=MonthlyCount)
async def get_monthly_summary(month: Optional[str] = Query(None)):
    """
    Get monthly summary (defaults to current month)
    Format: YYYY-MM
    """
    try:
        if not month:
            month = datetime.now(timezone.utc).strftime("%Y-%m")
        
        # Get all entries for the month
        entries = await db.entries.find(
            {"date": {"$regex": f"^{month}"}},
            {"_id": 0, "date": 1}
        ).to_list(10000)
        
        # Count by date
        date_counts = {}
        for entry in entries:
            date = entry["date"]
            date_counts[date] = date_counts.get(date, 0) + 1
        
        # Create daily counts list
        daily_counts = [
            DailyCount(date=date, count=count)
            for date, count in sorted(date_counts.items())
        ]
        
        return MonthlyCount(
            month=month,
            daily_counts=daily_counts,
            total=len(entries)
        )
    except Exception as e:
        logger.error(f"Failed to get monthly summary: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/files/{path:path}")
async def download_file(path: str):
    """
    Download file from object storage
    """
    try:
        # Get file from storage
        data, content_type = get_object(path)
        
        return Response(content=data, media_type=content_type)
    except Exception as e:
        logger.error(f"Failed to download file: {str(e)}")
        raise HTTPException(status_code=404, detail="File not found")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    try:
        init_storage()
        logger.info("Application started successfully")
    except Exception as e:
        logger.error(f"Startup failed: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()