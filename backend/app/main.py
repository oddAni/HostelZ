from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import datetime, timedelta
import uuid
from passlib.context import CryptContext
from jose import JWTError, jwt

app = FastAPI(title="Adventure Booking Platform", version="1.0.0")

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

packages_db = []
bookings_db = []
inquiries_db = []
users_db = []

SECRET_KEY = "your-secret-key-here-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

class Package(BaseModel):
    id: str
    name: str
    category: str  # camping, trekking, night_party, travel, adventure_sports
    description: str
    duration: str
    price: float
    max_participants: int
    included_items: List[str]
    image_url: str
    location: str

class BookingRequest(BaseModel):
    package_id: str
    customer_name: str
    customer_email: EmailStr
    customer_phone: str
    participants: int
    preferred_date: str
    special_requests: Optional[str] = None

class Booking(BaseModel):
    id: str
    package_id: str
    customer_name: str
    customer_email: str
    customer_phone: str
    participants: int
    preferred_date: str
    special_requests: Optional[str]
    booking_date: datetime
    status: str = "pending"

class InquiryRequest(BaseModel):
    name: str
    email: EmailStr
    phone: str
    subject: str
    message: str

class Inquiry(BaseModel):
    id: str
    name: str
    email: str
    phone: str
    subject: str
    message: str
    inquiry_date: datetime
    status: str = "new"

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    phone: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    id: str
    email: str
    full_name: str
    phone: str
    created_at: datetime
    is_active: bool = True

class UserInDB(User):
    hashed_password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class PaymentRequest(BaseModel):
    booking_id: str
    payment_method: str
    payment_id: str
    amount: float

def initialize_packages():
    sample_packages = [
        {
            "id": "rafting-001",
            "name": "Ganga River Rafting Adventure",
            "category": "adventure_sports",
            "description": "Experience the thrill of white water rafting on the holy Ganga river with professional guides and safety equipment.",
            "duration": "1 Day",
            "price": 1500.0,
            "max_participants": 12,
            "included_items": ["Safety gear", "Professional guide", "Lunch", "Transportation", "Photos"],
            "image_url": "https://plus.unsplash.com/premium_photo-1661891750465-4c3e1a5c6b8a?w=500",
            "location": "Rishikesh, Uttarakhand"
        },
        {
            "id": "bungee-001",
            "name": "Himalayan Bungee Jump",
            "category": "adventure_sports",
            "description": "Take the ultimate leap of faith with India's highest bungee jump surrounded by stunning Himalayan views.",
            "duration": "Half Day",
            "price": 3500.0,
            "max_participants": 1,
            "included_items": ["Safety equipment", "Professional instructor", "Certificate", "Photos", "Video"],
            "image_url": "https://images.unsplash.com/photo-1598610882061-4eeb4d3d6d8a?w=500",
            "location": "Rishikesh, Uttarakhand"
        },
        {
            "id": "trek-001",
            "name": "Valley of Flowers Trek",
            "category": "trekking",
            "description": "Discover the UNESCO World Heritage site with its stunning alpine flowers and breathtaking mountain views.",
            "duration": "6 Days, 5 Nights",
            "price": 12000.0,
            "max_participants": 15,
            "included_items": ["Professional guide", "Meals", "Accommodation", "Permits", "Transportation"],
            "image_url": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=500",
            "location": "Chamoli, Uttarakhand"
        },
        {
            "id": "camp-001",
            "name": "Himalayan Base Camp",
            "category": "camping",
            "description": "Camp under the stars in the lap of Himalayas with bonfire, local cuisine and mountain views.",
            "duration": "2 Days, 1 Night",
            "price": 2500.0,
            "max_participants": 20,
            "included_items": ["Tent", "Sleeping bag", "Meals", "Bonfire", "Guide"],
            "image_url": "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=500",
            "location": "Auli, Uttarakhand"
        },
        {
            "id": "party-001",
            "name": "Riverside Night Party",
            "category": "night_party",
            "description": "Enjoy music, dance and bonfire by the Ganga riverside with live DJ and local cultural performances.",
            "duration": "1 Night",
            "price": 1200.0,
            "max_participants": 50,
            "included_items": ["DJ Music", "Bonfire", "Snacks", "Drinks", "Cultural show"],
            "image_url": "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=500",
            "location": "Rishikesh, Uttarakhand"
        },
        {
            "id": "travel-001",
            "name": "Uttarakhand Hill Station Tour",
            "category": "travel",
            "description": "Explore the beautiful hill stations of Uttarakhand including Mussoorie, Nainital and Dehradun.",
            "duration": "7 Days, 6 Nights",
            "price": 18000.0,
            "max_participants": 25,
            "included_items": ["Hotels", "Transportation", "Guided tours", "Meals", "Sightseeing"],
            "image_url": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=500",
            "location": "Uttarakhand"
        },
        {
            "id": "zip-001",
            "name": "Flying Fox Zipline",
            "category": "adventure_sports",
            "description": "Soar through the air on Asia's longest zipline with stunning views of the Himalayas and Ganga valley.",
            "duration": "2 Hours",
            "price": 2000.0,
            "max_participants": 8,
            "included_items": ["Safety gear", "Professional guide", "Certificate", "Photos"],
            "image_url": "https://images.unsplash.com/photo-1711992437606-4c3e1a5c6b8a?w=500",
            "location": "Rishikesh, Uttarakhand"
        },
        {
            "id": "trek-002",
            "name": "Kedarnath Yatra Trek",
            "category": "trekking",
            "description": "Spiritual journey to one of the most sacred temples in India through scenic mountain trails.",
            "duration": "4 Days, 3 Nights",
            "price": 8000.0,
            "max_participants": 20,
            "included_items": ["Guide", "Meals", "Accommodation", "Permits", "Helicopter option"],
            "image_url": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=500",
            "location": "Kedarnath, Uttarakhand"
        }
    ]
    
    for pkg_data in sample_packages:
        packages_db.append(Package(**pkg_data))

initialize_packages()

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def get_user(email: str):
    for user in users_db:
        if user.email == email:
            return UserInDB(**user.__dict__)
    return None

def authenticate_user(email: str, password: str):
    user = get_user(email)
    if not user:
        return False
    if not verify_password(password, user.hashed_password):
        return False
    return user

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str | None = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    user = get_user(email=email)
    if user is None:
        raise credentials_exception
    return user

@app.get("/healthz")
async def healthz():
    return {"status": "ok"}

@app.get("/packages", response_model=List[Package])
async def get_packages(category: Optional[str] = None):
    if category:
        return [pkg for pkg in packages_db if pkg.category == category]
    return packages_db

@app.get("/packages/{package_id}", response_model=Package)
async def get_package(package_id: str):
    package = next((pkg for pkg in packages_db if pkg.id == package_id), None)
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    return package

@app.post("/bookings", response_model=Booking)
async def create_booking(booking_request: BookingRequest):
    package = next((pkg for pkg in packages_db if pkg.id == booking_request.package_id), None)
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    
    if booking_request.participants > package.max_participants:
        raise HTTPException(status_code=400, detail=f"Maximum {package.max_participants} participants allowed")
    
    booking = Booking(
        id=str(uuid.uuid4()),
        package_id=booking_request.package_id,
        customer_name=booking_request.customer_name,
        customer_email=booking_request.customer_email,
        customer_phone=booking_request.customer_phone,
        participants=booking_request.participants,
        preferred_date=booking_request.preferred_date,
        special_requests=booking_request.special_requests,
        booking_date=datetime.now(),
        status="pending"
    )
    
    bookings_db.append(booking)
    return booking

@app.get("/bookings", response_model=List[Booking])
async def get_bookings():
    return bookings_db

@app.post("/inquiries", response_model=Inquiry)
async def create_inquiry(inquiry_request: InquiryRequest):
    inquiry = Inquiry(
        id=str(uuid.uuid4()),
        name=inquiry_request.name,
        email=inquiry_request.email,
        phone=inquiry_request.phone,
        subject=inquiry_request.subject,
        message=inquiry_request.message,
        inquiry_date=datetime.now(),
        status="new"
    )
    
    inquiries_db.append(inquiry)
    return inquiry

@app.get("/inquiries", response_model=List[Inquiry])
async def get_inquiries():
    return inquiries_db

@app.post("/auth/register", response_model=User)
async def register_user(user: UserCreate):
    if get_user(user.email):
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )
    
    hashed_password = get_password_hash(user.password)
    user_id = str(uuid.uuid4())
    
    db_user = UserInDB(
        id=user_id,
        email=user.email,
        full_name=user.full_name,
        phone=user.phone,
        created_at=datetime.now(),
        is_active=True,
        hashed_password=hashed_password
    )
    
    users_db.append(db_user)
    
    return User(
        id=db_user.id,
        email=db_user.email,
        full_name=db_user.full_name,
        phone=db_user.phone,
        created_at=db_user.created_at,
        is_active=db_user.is_active
    )

@app.post("/auth/login", response_model=Token)
async def login_user(user_credentials: UserLogin):
    user = authenticate_user(user_credentials.email, user_credentials.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/auth/me", response_model=User)
async def read_users_me(current_user: UserInDB = Depends(get_current_user)):
    return User(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        phone=current_user.phone,
        created_at=current_user.created_at,
        is_active=current_user.is_active
    )

@app.post("/bookings/protected", response_model=Booking)
async def create_protected_booking(
    booking_request: BookingRequest,
    current_user: UserInDB = Depends(get_current_user)
):
    package = next((pkg for pkg in packages_db if pkg.id == booking_request.package_id), None)
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    
    if booking_request.participants > package.max_participants:
        raise HTTPException(status_code=400, detail=f"Maximum {package.max_participants} participants allowed")
    
    booking = Booking(
        id=str(uuid.uuid4()),
        package_id=booking_request.package_id,
        customer_name=current_user.full_name,
        customer_email=current_user.email,
        customer_phone=current_user.phone,
        participants=booking_request.participants,
        preferred_date=booking_request.preferred_date,
        special_requests=booking_request.special_requests,
        booking_date=datetime.now(),
        status="pending"
    )
    
    bookings_db.append(booking)
    return booking

@app.post("/payments/process")
async def process_payment(
    payment_request: PaymentRequest,
    current_user: UserInDB = Depends(get_current_user)
):
    booking = next((b for b in bookings_db if b.id == payment_request.booking_id), None)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if booking.customer_email != current_user.email:
        raise HTTPException(status_code=403, detail="Not authorized to pay for this booking")
    
    booking.status = "confirmed"
    
    return {
        "message": "Payment processed successfully",
        "payment_id": payment_request.payment_id,
        "booking_id": payment_request.booking_id,
        "amount": payment_request.amount,
        "status": "completed"
    }

@app.get("/bookings/my", response_model=List[Booking])
async def get_my_bookings(current_user: UserInDB = Depends(get_current_user)):
    user_bookings = [b for b in bookings_db if b.customer_email == current_user.email]
    return user_bookings
