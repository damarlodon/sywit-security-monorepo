from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..config import SECURITY_MODE
from ..database import get_db
from ..models import ActivityLog, Notification, User
from ..schemas import ChangePasswordRequest, ToggleMFARequest
from ..security import (
    build_otpauth_uri,
    generate_qr_data_url,
    generate_totp_secret,
    get_current_user,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/api/account", tags=["Account Settings"])


@router.put("/password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.old_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password lama tidak sesuai.",
        )
    if payload.old_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password baru harus berbeda dari password lama.",
        )

    current_user.password_hash = hash_password(payload.new_password)
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action_text="memperbarui password akun pribadi",
        )
    )
    db.add(
        Notification(
            user_id=current_user.id,
            title="Password Berhasil Diubah",
            message="Password akun Sywit Anda telah diperbarui.",
            type="security",
            is_read=False,
        )
    )
    db.commit()
    return {"message": "Password berhasil diperbarui."}


@router.get("/mfa")
def get_account_mfa(current_user: User = Depends(get_current_user)):
    uri = build_otpauth_uri(current_user.email, current_user.totp_secret)
    return {
        "is_mfa_enabled": current_user.is_mfa_enabled,
        "security_mode": SECURITY_MODE,
        "secret": current_user.totp_secret,
        "otpauth_uri": uri,
        "qr_code": generate_qr_data_url(uri),
    }


@router.post("/mfa/reset")
def reset_account_mfa(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    new_secret = generate_totp_secret()
    current_user.totp_secret = new_secret
    current_user.is_mfa_enabled = True
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action_text="membuat ulang kunci MFA TOTP Authenticator",
        )
    )
    db.commit()
    uri = build_otpauth_uri(current_user.email, new_secret)
    return {
        "message": "Kunci MFA Authenticator berhasil direset. Pindai QR baru Anda.",
        "is_mfa_enabled": True,
        "secret": new_secret,
        "otpauth_uri": uri,
        "qr_code": generate_qr_data_url(uri),
    }


@router.patch("/mfa/toggle")
def toggle_account_mfa(
    payload: ToggleMFARequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.is_mfa_enabled = payload.enabled
    db.commit()
    return {
        "is_mfa_enabled": current_user.is_mfa_enabled,
        "message": "MFA diaktifkan." if payload.enabled else "MFA dinonaktifkan.",
    }
