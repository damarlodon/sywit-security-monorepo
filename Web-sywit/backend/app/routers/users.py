from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ActivityLog, Notification, User
from ..schemas import CreateUserRequest, UpdateUserRequest
from ..security import (
    build_otpauth_uri,
    generate_qr_data_url,
    generate_totp_secret,
    get_current_user,
    hash_password,
    require_admin,
    serialize_user,
)

router = APIRouter(tags=["Users & Directory"])


@router.get("/api/users")
def list_users(
    department: str = Query(default="Semua"),
    role: str = Query(default="Semua"),
    search: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(User)
    if department and department not in ("Semua", "Semua Departemen"):
        query = query.filter(User.department == department)
    if role and role not in ("Semua", "Semua Peran"):
        query = query.filter(User.role == role.lower())
    users = query.order_by(User.is_online.desc(), User.full_name.asc()).all()

    if search:
        kw = search.strip().lower()
        users = [
            u
            for u in users
            if kw in u.full_name.lower()
            or kw in u.email.lower()
            or kw in u.department.lower()
            or kw in u.job_title.lower()
        ]

    all_users = db.query(User).all()
    dept_counts = {}
    for u in all_users:
        dept_counts[u.department] = dept_counts.get(u.department, 0) + 1
    total_all = len(all_users) or 1

    dept_summary = [
        {
            "department": d,
            "count": c,
            "percent": round((c / total_all) * 100),
        }
        for d, c in sorted(dept_counts.items(), key=lambda kv: kv[1], reverse=True)
    ]

    is_filtered = bool(department and department not in ("Semua", "Semua Departemen"))
    return {
        "users": [serialize_user(u) for u in users],
        "active_department": department if is_filtered else "Semua",
        "stats": {
            "total_employees": len(users),
            "online_count": len([u for u in users if u.is_online]),
            "department_count": len({u.department for u in users}),
            "mfa_active_count": len([u for u in users if u.is_mfa_enabled]),
            "global_total_employees": len(all_users),
            "global_online_count": len([u for u in all_users if u.is_online]),
            "global_department_count": len(dept_counts),
        },
        "department_summary": dept_summary,
    }


@router.post("/api/admin/users", status_code=status.HTTP_201_CREATED)
def create_user(
    payload: CreateUserRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    email = payload.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email tersebut sudah terdaftar.",
        )

    role = payload.role.strip().lower()
    if role not in ("administrator", "karyawan"):
        role = "karyawan"

    totp_secret = generate_totp_secret()
    new_user = User(
        full_name=payload.full_name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        department=payload.department.strip(),
        role=role,
        job_title=(payload.job_title or "Staff Internal").strip(),
        extension=(payload.extension or "Ext. 105").strip(),
        location=(payload.location or "Kantor Pusat, Lt. 4").strip(),
        totp_secret=totp_secret,
        is_mfa_enabled=True,
        is_online=False,
    )
    db.add(new_user)
    db.add(
        ActivityLog(
            user_id=admin_user.id,
            action_text=f"menambahkan akun baru {new_user.full_name} ({new_user.department})",
        )
    )
    db.add(
        Notification(
            user_id=None,
            title="Akun Karyawan Baru Dibuat",
            message=f"{admin_user.full_name} membuat akun {new_user.full_name} ({new_user.email}) dengan role {new_user.role}.",
            type="account_created",
            is_read=False,
        )
    )
    db.commit()
    db.refresh(new_user)

    uri = build_otpauth_uri(new_user.email, totp_secret)
    return {
        "message": "Akun karyawan berhasil dibuat.",
        "user": serialize_user(new_user),
        "mfa_setup": {
            "secret": totp_secret,
            "qr_code": generate_qr_data_url(uri),
        },
    }


@router.put("/api/admin/users/{user_id}")
def update_user(
    user_id: int,
    payload: UpdateUserRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Pengguna tidak ditemukan.")

    if payload.full_name is not None:
        target.full_name = payload.full_name.strip()
    if payload.department is not None:
        target.department = payload.department.strip()
    if payload.role is not None and payload.role.lower() in ("administrator", "karyawan"):
        target.role = payload.role.lower()
    if payload.job_title is not None:
        target.job_title = payload.job_title.strip()
    if payload.extension is not None:
        target.extension = payload.extension.strip()
    if payload.location is not None:
        target.location = payload.location.strip()

    db.add(
        ActivityLog(
            user_id=admin_user.id,
            action_text=f"memperbarui profil akun {target.full_name}",
        )
    )
    db.commit()
    db.refresh(target)
    return {"user": serialize_user(target)}


@router.post("/api/admin/users/{user_id}/reset-mfa")
def admin_reset_mfa(
    user_id: int,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Pengguna tidak ditemukan.")

    new_secret = generate_totp_secret()
    target.totp_secret = new_secret
    target.is_mfa_enabled = True
    db.add(
        ActivityLog(
            user_id=admin_user.id,
            action_text=f"mereset MFA Authenticator milik {target.full_name}",
        )
    )
    db.add(
        Notification(
            user_id=target.id,
            title="MFA Direset Administrator",
            message=f"{admin_user.full_name} mereset kode TOTP Authenticator akun Anda.",
            type="security",
            is_read=False,
        )
    )
    db.commit()
    uri = build_otpauth_uri(target.email, new_secret)
    return {
        "message": f"MFA untuk {target.full_name} berhasil direset.",
        "secret": new_secret,
        "qr_code": generate_qr_data_url(uri),
    }
