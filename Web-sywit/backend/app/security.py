import base64
import io
import re
import threading
import time
import uuid
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple

import bcrypt
import jwt
import pyotp
import qrcode
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from .config import (
    COOKIE_NAME,
    JWT_ALGORITHM,
    JWT_EXPIRE_HOURS,
    JWT_SECRET,
    LOGIN_LOCK_WINDOW_SEC,
    LOGIN_MAX_ATTEMPTS,
    MFA_MAX_ATTEMPTS,
)
from .database import get_db
from .models import SecurityAuditLog, User


def hash_password(plain_password: str) -> str:
    salt = bcrypt.gensalt(rounds=10)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            password_hash.encode("utf-8"),
        )
    except Exception:
        return False


def generate_totp_secret() -> str:
    return pyotp.random_base32()


def build_otpauth_uri(email: str, secret: str) -> str:
    return pyotp.totp.TOTP(secret).provisioning_uri(
        name=email,
        issuer_name="Sywit Portal",
    )


def generate_qr_data_url(otpauth_uri: str) -> str:
    qr = qrcode.QRCode(version=1, box_size=6, border=2)
    qr.add_data(otpauth_uri)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#0f172a", back_color="#ffffff")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    encoded = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def verify_totp_code(secret: str, code: str) -> bool:
    return verify_totp_code_with_step(secret, code) is not None


def verify_totp_code_with_step(secret: str, code: str) -> Optional[int]:
    """Return the matched 30s TOTP step index for anti-replay protection, or None."""
    if not code or not code.strip().isdigit() or len(code.strip()) != 6:
        return None
    cleaned = code.strip()
    totp = pyotp.TOTP(secret)
    now_step = int(time.time()) // totp.interval
    for offset in (0, -1, 1):
        step = now_step + offset
        if totp.at(step * totp.interval) == cleaned:
            return step
    return None


def validate_strong_password(password: str) -> Optional[str]:
    """Return an Indonesian validation message if weak, else None."""
    if len(password or "") < 8:
        return "Password minimal 8 karakter."
    if not re.search(r"[A-Z]", password):
        return "Password harus mengandung minimal 1 huruf besar (A-Z)."
    if not re.search(r"[a-z]", password):
        return "Password harus mengandung minimal 1 huruf kecil (a-z)."
    if not re.search(r"\d", password):
        return "Password harus mengandung minimal 1 angka (0-9)."
    if not re.search(r"[^A-Za-z0-9]", password):
        return "Password harus mengandung minimal 1 simbol (mis. !@#$%^&*)."
    return None


# --- In-memory brute-force & MFA token revocation guards ---
_guard_lock = threading.Lock()
_login_failures: dict[str, list[float]] = defaultdict(list)
_mfa_failures: dict[str, int] = {}
_mfa_revoked: dict[str, float] = {}


def extract_client_ip(request: Request) -> str:
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip.strip()
    fwd = request.headers.get("X-Forwarded-For")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _prune_login_attempts(key: str, now: float) -> list[float]:
    cutoff = now - LOGIN_LOCK_WINDOW_SEC
    recent = [ts for ts in _login_failures.get(key, []) if ts >= cutoff]
    if recent:
        _login_failures[key] = recent
    else:
        _login_failures.pop(key, None)
    return recent


def check_login_lockout(ip: str, email: str) -> Tuple[bool, int]:
    key = f"{ip}:{email}"
    now = time.time()
    with _guard_lock:
        recent = _prune_login_attempts(key, now)
        if len(recent) >= LOGIN_MAX_ATTEMPTS:
            retry_after = max(1, int(LOGIN_LOCK_WINDOW_SEC - (now - recent[0])))
            return True, retry_after
        return False, 0


def record_login_failure(ip: str, email: str) -> int:
    key = f"{ip}:{email}"
    now = time.time()
    with _guard_lock:
        recent = _prune_login_attempts(key, now)
        recent.append(now)
        _login_failures[key] = recent
        return max(0, LOGIN_MAX_ATTEMPTS - len(recent))


def clear_login_failures(ip: str, email: str) -> None:
    key = f"{ip}:{email}"
    with _guard_lock:
        _login_failures.pop(key, None)


def _prune_mfa_revoked(now: float) -> None:
    expired = [j for j, exp in _mfa_revoked.items() if exp < now]
    for j in expired:
        _mfa_revoked.pop(j, None)
        _mfa_failures.pop(j, None)


def is_mfa_token_revoked(jti: Optional[str]) -> bool:
    if not jti:
        return False
    now = time.time()
    with _guard_lock:
        _prune_mfa_revoked(now)
        return jti in _mfa_revoked


def record_mfa_failure(jti: Optional[str]) -> Tuple[int, bool]:
    """Return (remaining_attempts, revoked_now)."""
    if not jti:
        return 0, True
    now = time.time()
    with _guard_lock:
        _prune_mfa_revoked(now)
        count = _mfa_failures.get(jti, 0) + 1
        _mfa_failures[jti] = count
        if count >= MFA_MAX_ATTEMPTS:
            _mfa_revoked[jti] = now + 900
            return 0, True
        return max(0, MFA_MAX_ATTEMPTS - count), False


def revoke_mfa_token(jti: Optional[str]) -> None:
    if not jti:
        return
    now = time.time()
    with _guard_lock:
        _prune_mfa_revoked(now)
        _mfa_revoked[jti] = now + 900
        _mfa_failures.pop(jti, None)


def create_access_token(user_id: int, role: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "role": role,
        "type": "session",
        "iat": now,
        "exp": now + timedelta(hours=JWT_EXPIRE_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def create_mfa_token(user_id: int) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "type": "mfa_pending",
        "jti": uuid.uuid4().hex,
        "iat": now,
        "exp": now + timedelta(minutes=10),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.PyJWTError:
        return None


def serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "department": user.department,
        "job_title": user.job_title,
        "extension": user.extension,
        "location": user.location,
        "role": user.role,
        "is_mfa_enabled": user.is_mfa_enabled,
        "mfa_enrolled": bool(user.mfa_enrolled),
        "is_online": user.is_online,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


def extract_session_token(request: Request) -> Optional[str]:
    token = request.cookies.get(COOKIE_NAME)
    if token:
        return token
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header.split(" ", 1)[1].strip()
    return None


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    token = extract_session_token(request)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesi tidak ditemukan. Silakan login terlebih dahulu.",
        )
    payload = decode_token(token)
    if not payload or payload.get("type") != "session":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesi tidak valid atau telah berakhir.",
        )
    user_id = int(payload["sub"])
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Akun tidak ditemukan.",
        )
    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "administrator":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Akses ditolak. Fitur ini khusus Administrator.",
        )
    return current_user


def log_security_event(
    db: Session,
    event_type: str,
    status_label: str,
    detail: str,
    *,
    request: Optional[Request] = None,
    user: Optional[User] = None,
    actor_email: Optional[str] = None,
    severity: str = "info",
) -> None:
    """Record a security audit trail entry safely without breaking the caller."""
    try:
        entry = SecurityAuditLog(
            user_id=user.id if user else None,
            actor_email=(actor_email or (user.email if user else "anonymous"))[:150],
            ip_address=extract_client_ip(request)[:64] if request else "internal",
            event_type=event_type[:64],
            severity=severity if severity in ("info", "warn", "critical") else "info",
            status=status_label if status_label in ("success", "blocked", "failed") else "success",
            detail=detail,
        )
        db.add(entry)
        db.commit()
    except Exception:
        db.rollback()
