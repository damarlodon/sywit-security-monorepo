from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy.orm import Session

from ..config import COOKIE_NAME, COOKIE_SECURE, JWT_EXPIRE_HOURS, SECURITY_MODE
from ..database import get_db
from ..models import User
from ..schemas import LoginRequest, MFAVerifyRequest
from ..security import (
    build_otpauth_uri,
    check_login_lockout,
    clear_login_failures,
    create_access_token,
    create_mfa_token,
    decode_token,
    extract_client_ip,
    extract_session_token,
    generate_qr_data_url,
    get_current_user,
    is_mfa_token_revoked,
    log_security_event,
    record_login_failure,
    record_mfa_failure,
    revoke_mfa_token,
    serialize_user,
    verify_password,
    verify_totp_code_with_step,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=COOKIE_SECURE,
        max_age=JWT_EXPIRE_HOURS * 3600,
        path="/",
    )


@router.post("/login")
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    email = payload.email.strip().lower()
    client_ip = extract_client_ip(request)

    if SECURITY_MODE == "secure":
        locked, retry_after = check_login_lockout(client_ip, email)
        if locked:
            log_security_event(
                db,
                "LOGIN_LOCKOUT",
                "blocked",
                f"Percobaan login diblokir (brute-force) selama {retry_after}s",
                request=request,
                actor_email=email,
                severity="critical",
            )
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Terlalu banyak percobaan login gagal. Coba lagi dalam {retry_after} detik.",
                headers={"Retry-After": str(retry_after)},
            )

    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        if SECURITY_MODE == "secure":
            remaining = record_login_failure(client_ip, email)
            log_security_event(
                db,
                "LOGIN_FAILED",
                "failed",
                f"Email atau password salah (sisa percobaan: {remaining})",
                request=request,
                user=user,
                actor_email=email,
                severity="warn",
            )
            hint = (
                f" Sisa percobaan: {remaining}."
                if remaining > 0
                else " Akun sementara dikunci 5 menit."
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Email atau password salah.{hint}",
            )
        log_security_event(
            db,
            "LOGIN_FAILED",
            "failed",
            "Email atau password salah (mode vulnerable)",
            request=request,
            user=user,
            actor_email=email,
            severity="warn",
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email atau password salah.",
        )

    clear_login_failures(client_ip, email)

    if SECURITY_MODE == "secure" and user.is_mfa_enabled:
        mfa_token = create_mfa_token(user.id)
        enroll_required = not bool(user.mfa_enrolled)
        return {
            "mfa_required": True,
            "mfa_enroll_required": enroll_required,
            "mfa_token": mfa_token,
            "security_mode": SECURITY_MODE,
            "email": user.email,
            "full_name": user.full_name,
        }

    # Vulnerable mode bypasses MFA and logs straight in
    user.is_online = True
    db.commit()
    log_security_event(
        db,
        "LOGIN_SUCCESS",
        "success",
        "Login berhasil (mode vulnerable, MFA dilewati)",
        request=request,
        user=user,
        severity="warn",
    )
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
    via_mfa_token = False
    if mfa_token:
        payload = decode_token(mfa_token)
        if (
            not payload
            or payload.get("type") != "mfa_pending"
            or is_mfa_token_revoked(payload.get("jti"))
        ):
            raise HTTPException(status_code=401, detail="Token MFA tidak valid atau kedaluwarsa.")
        user = db.query(User).filter(User.id == int(payload["sub"])).first()
        via_mfa_token = True
    else:
        token = extract_session_token(request)
        if token:
            payload = decode_token(token)
            if payload and payload.get("type") == "session":
                user = db.query(User).filter(User.id == int(payload["sub"])).first()

    if not user:
        raise HTTPException(status_code=401, detail="Autentikasi diperlukan untuk setup MFA.")

    # Opsi B Hardening: QR setup via mfa_token is ONLY allowed during first-time enrollment
    # or after an Administrator explicitly resets the employee's MFA (mfa_enrolled == False).
    if via_mfa_token and SECURITY_MODE == "secure" and user.mfa_enrolled:
        log_security_event(
            db,
            "MFA_QR_BLOCKED",
            "blocked",
            "Percobaan mengambil ulang QR MFA lewat mfa_token ditolak (sudah terdaftar)",
            request=request,
            user=user,
            severity="warn",
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="QR Code MFA sudah terdaftar & terkunci. Hubungi Administrator untuk reset jika HP Anda hilang.",
        )

    uri = build_otpauth_uri(user.email, user.totp_secret)
    qr_data_url = generate_qr_data_url(uri)
    return {
        "email": user.email,
        "secret": user.totp_secret,
        "otpauth_uri": uri,
        "qr_code": qr_data_url,
        "is_mfa_enabled": user.is_mfa_enabled,
        "mfa_enrolled": bool(user.mfa_enrolled),
    }


@router.post("/mfa/verify")
def mfa_verify(
    payload: MFAVerifyRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    decoded = decode_token(payload.mfa_token)
    jti = decoded.get("jti") if decoded else None
    if not decoded or decoded.get("type") != "mfa_pending" or is_mfa_token_revoked(jti):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesi verifikasi MFA telah berakhir atau terkunci. Silakan login ulang.",
        )

    user = db.query(User).filter(User.id == int(decoded["sub"])).first()
    if not user:
        raise HTTPException(status_code=404, detail="Pengguna tidak ditemukan.")

    matched_step = verify_totp_code_with_step(user.totp_secret, payload.code)
    if matched_step is None:
        if SECURITY_MODE == "secure":
            remaining, revoked = record_mfa_failure(jti)
            if revoked:
                log_security_event(
                    db,
                    "MFA_TOKEN_REVOKED",
                    "blocked",
                    "Token MFA dibatalkan setelah 5x kode OTP salah",
                    request=request,
                    user=user,
                    severity="critical",
                )
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Terlalu banyak kode OTP salah. Sesi MFA dibatalkan — silakan login ulang.",
                )
            log_security_event(
                db,
                "MFA_VERIFY_FAILED",
                "failed",
                f"Kode OTP salah (sisa percobaan: {remaining})",
                request=request,
                user=user,
                severity="warn",
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Kode 6-digit Authenticator salah atau kedaluwarsa. Sisa percobaan: {remaining}.",
            )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Kode 6-digit Authenticator salah atau kedaluwarsa.",
        )

    # Anti-replay: reject reusing an already-accepted TOTP code inside its 30s window
    if (
        SECURITY_MODE == "secure"
        and user.last_totp_step is not None
        and matched_step <= user.last_totp_step
    ):
        log_security_event(
            db,
            "MFA_REPLAY_BLOCKED",
            "blocked",
            "Percobaan menggunakan ulang kode OTP di jendela 30 detik yang sama ditolak",
            request=request,
            user=user,
            severity="warn",
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Kode OTP ini baru saja digunakan. Tunggu kode 6-digit berikutnya (30 detik).",
        )

    was_pending = not bool(user.mfa_enrolled)
    user.last_totp_step = matched_step
    user.mfa_enrolled = True
    user.is_online = True
    db.commit()
    revoke_mfa_token(jti)
    log_security_event(
        db,
        "MFA_ENROLL_COMPLETED" if was_pending else "MFA_VERIFY_SUCCESS",
        "success",
        "Pendaftaran MFA mandiri selesai & akun terkunci" if was_pending else "Login berhasil dengan verifikasi MFA TOTP",
        request=request,
        user=user,
        severity="info",
    )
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
                log_security_event(
                    db,
                    "LOGOUT",
                    "success",
                    "Pengguna keluar dari sesi",
                    request=request,
                    user=user,
                    severity="info",
                )
    response.delete_cookie(COOKIE_NAME, path="/")
    return {"status": "logged_out"}


@router.get("/me")
def me(current_user: User = Depends(get_current_user)):
    return {
        "user": serialize_user(current_user),
        "security_mode": SECURITY_MODE,
    }
