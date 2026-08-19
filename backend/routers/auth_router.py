from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter(prefix="/api/v1/auth", tags=["Auth"])


@router.post("/register", response_model=schemas.TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: schemas.UserRegister, db: Session = Depends(get_db)):
    # Check if user already exists
    existing = db.query(models.User).filter(models.User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    # Validate role (officer | government only)
    role = payload.role.lower()
    if role not in ["officer", "government"]:
        role = "officer"

    # Hash password
    pwd_hash = auth.hash_password(payload.password)

    user = models.User(
        name=payload.name,
        email=payload.email.lower(),
        password_hash=pwd_hash,
        role=role,
        district_id=payload.district_id,
        ward=payload.ward,
        phone=payload.phone,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Create tokens
    access_token = auth.create_access_token({"sub": str(user.id), "role": user.role})
    refresh_token = auth.create_refresh_token({"sub": str(user.id), "role": user.role})

    user_out = schemas.UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        district_id=user.district_id,
        district_name=user.district.name if user.district else None,
        ward=user.ward,
        phone=user.phone,
        created_at=user.created_at,
    )

    return schemas.TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=user_out,
    )


@router.post("/login", response_model=schemas.TokenResponse)
def login(payload: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == payload.email.lower()).first()
    if not user or not auth.verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    access_token = auth.create_access_token({"sub": str(user.id), "role": user.role})
    refresh_token = auth.create_refresh_token({"sub": str(user.id), "role": user.role})

    user_out = schemas.UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        district_id=user.district_id,
        district_name=user.district.name if user.district else None,
        ward=user.ward,
        phone=user.phone,
        created_at=user.created_at,
    )

    return schemas.TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=user_out,
    )


@router.post("/refresh", response_model=schemas.TokenResponse)
def refresh_token(payload: schemas.RefreshRequest, db: Session = Depends(get_db)):
    decoded = auth.decode_token(payload.refresh_token, token_type="refresh")
    user_id = decoded.get("sub")
    user = db.query(models.User).filter(models.User.id == int(user_id)).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    access_token = auth.create_access_token({"sub": str(user.id), "role": user.role})
    new_refresh_token = auth.create_refresh_token({"sub": str(user.id), "role": user.role})

    user_out = schemas.UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        district_id=user.district_id,
        district_name=user.district.name if user.district else None,
        ward=user.ward,
        phone=user.phone,
        created_at=user.created_at,
    )

    return schemas.TokenResponse(
        access_token=access_token,
        refresh_token=new_refresh_token,
        user=user_out,
    )


@router.get("/me", response_model=schemas.UserOut)
def get_me(current_user: models.User = Depends(auth.get_current_user)):
    return schemas.UserOut(
        id=current_user.id,
        name=current_user.name,
        email=current_user.email,
        role=current_user.role,
        district_id=current_user.district_id,
        district_name=current_user.district.name if current_user.district else None,
        ward=current_user.ward,
        phone=current_user.phone,
        created_at=current_user.created_at,
    )
