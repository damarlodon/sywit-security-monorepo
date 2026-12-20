from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy.orm import Session

from ..config import COOKIE_NAME, JWT_EXPIRE_HOURS, SECURITY_MODE
from ..database import get_db
from ..models import User
from ..schemas import LoginRequest, MFAVerifyRequest
from ..security import (
    build_otpauth_uri,
    create_access_token,
    create_mfa_token,
    decode_token,
    extract_session_token,
    generate_qr_data_url,
    get_current_user,
    serialize_user,
    verify_password,
    verify_totp_code,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=False,  # set True behind HTTPS in production
        max_age=JWT_EXPIRE_HOURS * 3600,
        path="/",
    )


@router.post("/login")
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email atau password salah.",
        )

    if SECURITY_MODE == "secure" and user.is_mfa_enabled:
        mfa_token = create_mfa_token(user.id)
        return {
            "mfa_required": True,
            "mfa_token": mfa_token,
            "security_mode": SECURITY_MODE,
            "email": user.email,
            "full_name": user.full_name,
        }

    # Vulnerable mode bypasses MFA and logs straight in
    user.is_online = True
    db.commit()
    token = create_access_token(user.id, user.role)
    _set_session_cookie(response, token)
    return {
        "mfa_required": False,
        "security_mode": SECURITY_MODE,
        "user": serialize_user(user),
    }


@router.get("/mfa/setup")
def mfa_setup(
    request: Request,
    mfa_token: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    user = None
    if mfa_token:
        payload = decode_token(mfa_token)
        if not payload or payload.get("type") != "mfa_pending":
            raise HTTPException(status_code=401, detail="Token MFA tidak valid atau kedaluwarsa.")
        user = db.query(User).filter(User.id == int(payload["sub"])).first()
    else:
        token = extract_session_token(request)
        if token:
            payload = decode_token(token)
            if payload and payload.get("type") == "session":
                user = db.query(User).filter(User.id == int(payload["sub"])).first()

    if not user:
        raise HTTPException(status_code=401, detail="Autentikasi diperlukan untuk setup MFA.")

    uri = build_otpauth_uri(user.email, user.totp_secret)
    qr_data_url = generate_qr_data_url(uri)
    return {
        "email": user.email,
        "secret": user.totp_secret,
        "otpauth_uri": uri,
        "qr_code": qr_data_url,
        "is_mfa_enabled": user.is_mfa_enabled,
    }


@router.post("/mfa/verify")
def mfa_verify(payload: MFAVerifyRequest, response: Response, db: Session = Depends(get_db)):
    decoded = decode_token(payload.mfa_token)
    if not decoded or decoded.get("type") != "mfa_pending":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesi verifikasi MFA telah berakhir. Silakan login ulang.",
        )

    user = db.query(User).filter(User.id == int(decoded["sub"])).first()
    if not user:
        raise HTTPException(status_code=404, detail="Pengguna tidak ditemukan.")

    if not verify_totp_code(user.totp_secret, payload.code):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Kode 6-digit Authenticator salah atau kedaluwarsa.",
        )

    user.is_online = True
    db.commit()
    token = create_access_token(user.id, user.role)
    _set_session_cookie(response, token)
    return {
        "verified": True,
        "security_mode": SECURITY_MODE,
        "user": serialize_user(user),
    }


@router.post("/logout")
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    token = extract_session_token(request)
    if token:
        decoded = decode_token(token)
        if decoded and decoded.get("type") == "session":
            user = db.query(User).filter(User.id == int(decoded["sub"])).first()
            if user:
                user.is_online = False
                db.commit()
    response.delete_cookie(COOKIE_NAME, path="/")
    return {"status": "logged_out"}


@router.get("/me")
def me(current_user: User = Depends(get_current_user)):
    return {
        "user": serialize_user(current_user),
        "security_mode": SECURITY_MODE,
    }
