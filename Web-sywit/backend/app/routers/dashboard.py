from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..config import SECURITY_MODE, STORAGE_DRIVER
from ..database import get_db
from ..models import ActivityLog, FileRecord, SalesRecord, User
from ..security import get_current_user, serialize_user

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


def _can_view_file(user: User, file_obj: FileRecord) -> bool:
    if user.role == "administrator":
        return True
    if file_obj.uploaded_by == user.id:
        return True
    if file_obj.access_level == "semua_karyawan":
        return True
    if file_obj.access_level == "hanya_departemen" and file_obj.department == user.department:
        return True
    return False


@router.get("")
def get_dashboard(
    department: str = Query(default="Semua"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    is_admin = current_user.role == "administrator"

    all_files = db.query(FileRecord).order_by(FileRecord.created_at.desc()).all()
    visible_files = [f for f in all_files if _can_view_file(current_user, f)]

    is_filtered = bool(department and department not in ("Semua", "Semua Berkas", "Semua File"))
    if is_filtered:
        filtered_files = [f for f in visible_files if f.department.lower() == department.lower()]
        dept_users = db.query(User).filter(func.lower(User.department) == department.lower()).all()
    else:
        filtered_files = visible_files
        dept_users = db.query(User).all()

    total_storage_kb = sum(f.file_size_kb for f in filtered_files)
    base_capacity_mb = 2048
    used_mb = round(total_storage_kb / 1024, 2)

    online_count = len([u for u in dept_users if u.is_online])
    total_users = len(dept_users)
    global_online_count = db.query(func.count(User.id)).filter(User.is_online.is_(True)).scalar() or 0
    global_total_users = db.query(func.count(User.id)).scalar() or 0

    sales_q = db.query(func.sum(SalesRecord.revenue_idr)).filter(SalesRecord.month == "Des")
    if is_filtered:
        sales_q = sales_q.filter(func.lower(SalesRecord.department) == department.lower())
    des_revenue = sales_q.scalar() or 0

    activities = (
        db.query(ActivityLog)
        .order_by(ActivityLog.created_at.desc())
        .limit(8)
        .all()
    )
    activity_items = [
        {
            "id": a.id,
            "user_name": a.user.full_name if a.user else "Sistem Sywit",
            "action_text": a.action_text,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a in activities
    ]

    users = sorted(dept_users, key=lambda u: (not u.is_online, u.full_name.lower()))[:8]

    my_file_count = len([f for f in visible_files if f.department == current_user.department])
    my_activity_count = (
        db.query(func.count(ActivityLog.id))
        .filter(ActivityLog.user_id == current_user.id)
        .scalar()
        or 0
    )

    all_folders = [
        {
            "name": "Laporan Penjualan & Keuangan Q4",
            "department": "Keuangan",
            "count": len([f for f in visible_files if f.department == "Keuangan"]),
            "size_kb": sum(f.file_size_kb for f in visible_files if f.department == "Keuangan"),
            "badge_color": "blue",
        },
        {
            "name": "Dokumen & Kebijakan Internal",
            "department": "SDM",
            "count": len([f for f in visible_files if f.department == "SDM"]),
            "size_kb": sum(f.file_size_kb for f in visible_files if f.department == "SDM"),
            "badge_color": "amber",
        },
        {
            "name": "Arsip Media & Foto Lapangan",
            "department": "Operasional",
            "count": len([f for f in visible_files if f.department == "Operasional"]),
            "size_kb": sum(f.file_size_kb for f in visible_files if f.department == "Operasional"),
            "badge_color": "slate",
        },
        {
            "name": "Riset & Data Produk",
            "department": "R&D",
            "count": len([f for f in visible_files if f.department == "R&D"]),
            "size_kb": sum(f.file_size_kb for f in visible_files if f.department == "R&D"),
            "badge_color": "sky",
        },
    ]
    if not is_admin:
        # Staff only see their own department folder + any folder containing shared 'semua_karyawan' files
        folder_summary = [
            fld for fld in all_folders if fld["department"] == current_user.department or fld["count"] > 0
        ]
    else:
        folder_summary = all_folders

    return {
        "security_mode": SECURITY_MODE,
        "storage_driver": STORAGE_DRIVER,
        "active_department": department if is_filtered else "Semua",
        "kpis": {
            "monthly_sales_idr": int(des_revenue),
            "monthly_sales_growth": "+14.2%",
            "total_files": len(filtered_files),
            "global_total_files": len(visible_files),
            "total_files_badge": f"di {department}" if is_filtered else "+8.5% minggu ini",
            "storage_used_mb": used_mb,
            "storage_capacity_mb": base_capacity_mb,
            "storage_percent": min(98, max(8, int((used_mb / base_capacity_mb) * 100) + 12)),
            "online_users": online_count,
            "total_users": total_users,
            "global_online_users": global_online_count,
            "global_total_users": global_total_users,
            "dept_files_count": my_file_count,
            "my_activities_count": my_activity_count,
        },
        "recent_files": [
            {
                "id": f.id,
                "original_name": f.original_name,
                "mime_type": f.mime_type,
                "file_size_kb": f.file_size_kb,
                "department": f.department,
                "folder_name": f.folder_name,
                "access_level": f.access_level,
                "status": f.status,
                "uploaded_by_name": f.uploader.full_name if f.uploader else "Sistem",
                "created_at": f.created_at.isoformat() if f.created_at else None,
            }
            for f in filtered_files[:5]
        ],
        "folder_summary": folder_summary,
        "activities": activity_items,
        "quick_contacts": [serialize_user(u) for u in users],
        "is_admin": is_admin,
    }
