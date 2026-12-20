import mimetypes
from pathlib import Path
from typing import Optional
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from sqlalchemy.orm import Session

from ..config import ALLOWED_EXTENSIONS, MAX_UPLOAD_SIZE_BYTES, SECURITY_MODE
from ..database import get_db
from ..models import ActivityLog, FileRecord, Notification, User
from ..security import get_current_user
from ..storage import get_storage_driver

router = APIRouter(prefix="/api/files", tags=["Files"])

DEPT_DEFAULT_FOLDERS = {
    "Keuangan": "Laporan Penjualan & Keuangan Q4",
    "SDM": "Dokumen & Kebijakan Internal",
    "Operasional": "Arsip Media & Foto Lapangan",
    "R&D": "Riset & Data Produk",
}


def _can_access_file(user: User, f: FileRecord) -> bool:
    if user.role == "administrator":
        return True
    if f.uploaded_by == user.id:
        return True
    if f.access_level == "semua_karyawan":
        return True
    if f.access_level == "hanya_departemen" and f.department == user.department:
        return True
    return False


def _serialize_file(f: FileRecord) -> dict:
    return {
        "id": f.id,
        "original_name": f.original_name,
        "mime_type": f.mime_type,
        "file_size_kb": f.file_size_kb,
        "department": f.department,
        "folder_name": f.folder_name,
        "access_level": f.access_level,
        "status": f.status,
        "download_count": f.download_count,
        "is_favorite": f.is_favorite,
        "uploaded_by": f.uploaded_by,
        "uploaded_by_name": (
            f"{f.uploader.full_name} (Admin)"
            if f.uploader and f.uploader.role == "administrator"
            else (f.uploader.full_name if f.uploader else "Sistem")
        ),
        "created_at": f.created_at.isoformat() if f.created_at else None,
    }


def _match_file_type(mime_type: str, filename: str, file_type: str) -> bool:
    if not file_type or file_type == "Semua":
        return True
    ext = Path(filename).suffix.lower()
    if file_type == "pdf":
        return "pdf" in mime_type or ext == ".pdf"
    if file_type == "image":
        return mime_type.startswith("image/") or ext in (".jpg", ".jpeg", ".png", ".webp")
    if file_type == "document":
        return ext in (".xlsx", ".xls", ".docx", ".doc", ".csv", ".txt")
    return True


@router.get("")
def list_files(
    department: str = Query(default="Semua"),
    access_level: str = Query(default="Semua"),
    file_type: str = Query(default="Semua"),
    tab: str = Query(default="all"),  # all | mine | shared | favorites
    search: Optional[str] = Query(default=None),
    sort: str = Query(default="newest"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    all_records = db.query(FileRecord).order_by(FileRecord.created_at.desc()).all()
    visible = [f for f in all_records if _can_access_file(current_user, f)]

    # Apply base scope filters BEFORE computing tab counts so badges always match visible rows
    scoped = visible
    if department and department not in ("Semua", "Semua Berkas", "Semua File"):
        scoped = [f for f in scoped if f.department.lower() == department.lower()]
    if access_level and access_level not in ("Semua", "Semua Akses"):
        scoped = [f for f in scoped if f.access_level == access_level]
    if file_type and file_type != "Semua":
        scoped = [f for f in scoped if _match_file_type(f.mime_type, f.original_name, file_type)]
    if search:
        kw = search.strip().lower()
        scoped = [
            f
            for f in scoped
            if kw in f.original_name.lower() or kw in f.department.lower()
        ]

    counts = {
        "all": len(scoped),
        "mine": len([f for f in scoped if f.uploaded_by == current_user.id]),
        "shared": len([f for f in scoped if f.uploaded_by != current_user.id]),
        "favorites": len([f for f in scoped if f.is_favorite]),
    }

    filtered = scoped
    if tab == "mine":
        filtered = [f for f in filtered if f.uploaded_by == current_user.id]
    elif tab == "shared":
        filtered = [f for f in filtered if f.uploaded_by != current_user.id]
    elif tab == "favorites":
        filtered = [f for f in filtered if f.is_favorite]

    if sort == "name":
        filtered.sort(key=lambda x: x.original_name.lower())
    elif sort == "size":
        filtered.sort(key=lambda x: x.file_size_kb, reverse=True)
    elif sort == "oldest":
        filtered.sort(key=lambda x: x.created_at)

    # Storage breakdown per department
    dept_sizes = {}
    for f in visible:
        dept_sizes[f.department] = dept_sizes.get(f.department, 0) + f.file_size_kb
    total_kb = sum(dept_sizes.values()) or 1
    breakdown = [
        {
            "department": dept,
            "size_kb": sz,
            "percent": round((sz / total_kb) * 100),
        }
        for dept, sz in sorted(dept_sizes.items(), key=lambda kv: kv[1], reverse=True)
    ]

    folders = [
        {
            "name": "Laporan Penjualan & Keuangan Q4",
            "department": "Keuangan",
            "count": len([f for f in visible if f.department == "Keuangan"]),
            "size_kb": sum(f.file_size_kb for f in visible if f.department == "Keuangan"),
            "meta": "Divisi Keuangan",
        },
        {
            "name": "Dokumen & Kebijakan Internal",
            "department": "SDM",
            "count": len([f for f in visible if f.department == "SDM"]),
            "size_kb": sum(f.file_size_kb for f in visible if f.department == "SDM"),
            "meta": "Divisi SDM",
        },
        {
            "name": "Arsip Media & Foto Lapangan",
            "department": "Operasional",
            "count": len([f for f in visible if f.department == "Operasional"]),
            "size_kb": sum(f.file_size_kb for f in visible if f.department == "Operasional"),
            "meta": "Divisi Operasional",
        },
        {
            "name": "Riset & Data Produk",
            "department": "R&D",
            "count": len([f for f in visible if f.department == "R&D"]),
            "size_kb": sum(f.file_size_kb for f in visible if f.department == "R&D"),
            "meta": "Divisi R&D",
        },
    ]
    if current_user.role != "administrator":
        folders = [
            fld for fld in folders if fld["department"] == current_user.department or fld["count"] > 0
        ]

    recent_activities = (
        db.query(ActivityLog)
        .order_by(ActivityLog.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "files": [_serialize_file(f) for f in filtered],
        "counts": counts,
        "folders": folders,
        "storage_breakdown": breakdown,
        "total_size_kb": sum(f.file_size_kb for f in visible),
        "active_links": [
            {
                "id": f.id,
                "original_name": f.original_name,
                "download_count": f.download_count,
            }
            for f in sorted(visible, key=lambda x: x.download_count, reverse=True)[:3]
        ],
        "activities": [
            {
                "id": a.id,
                "user_name": a.user.full_name if a.user else "Sistem",
                "action_text": a.action_text,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
            for a in recent_activities
        ],
    }


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_file(
    file: UploadFile = File(...),
    department: str = Form("Keuangan"),
    access_level: str = Form("semua_karyawan"),
    folder_name: Optional[str] = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    original_name = Path(file.filename or "berkas").name
    ext = Path(original_name).suffix.lower()
    content = await file.read()

    if SECURITY_MODE == "secure":
        if len(content) > MAX_UPLOAD_SIZE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ukuran berkas melebihi batas maksimal 10 MB.",
            )
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Tipe berkas '{ext}' tidak diizinkan. Gunakan: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
            )
    else:
        # Generous lab cap so host isn't filled up accidentally
        if len(content) > 50 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Ukuran file maksimal 50 MB pada mode lab.")

    if access_level not in ("semua_karyawan", "hanya_departemen", "terbatas_manajemen"):
        access_level = "semua_karyawan"

    mime_type = (
        file.content_type
        or mimetypes.guess_type(original_name)[0]
        or "application/octet-stream"
    )
    file_size_kb = max(1, round(len(content) / 1024))

    storage = get_storage_driver()
    stored_path = storage.save(original_name, content, mime_type)

    record = FileRecord(
        original_name=original_name,
        stored_path=stored_path,
        mime_type=mime_type,
        file_size_kb=file_size_kb,
        department=department,
        folder_name=folder_name or DEPT_DEFAULT_FOLDERS.get(department, "Umum"),
        access_level=access_level,
        status="Selesai",
        uploaded_by=current_user.id,
    )
    db.add(record)

    db.add(
        ActivityLog(
            user_id=current_user.id,
            action_text=f"mengunggah {original_name} ke folder #{department.lower()}",
        )
    )
    db.add(
        Notification(
            user_id=None,
            title="Berkas Baru Diunggah",
            message=f"{current_user.full_name} mengunggah {original_name} ke departemen {department}.",
            type="file_upload",
            is_read=False,
        )
    )
    db.commit()
    db.refresh(record)

    return {
        "message": "Berkas berhasil diunggah ke workspace.",
        "file": _serialize_file(record),
    }


@router.get("/{file_id}/download")
def download_file(
    file_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(FileRecord).filter(FileRecord.id == file_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Berkas tidak ditemukan.")
    if not _can_access_file(current_user, record):
        raise HTTPException(status_code=403, detail="Anda tidak memiliki akses ke berkas ini.")

    storage = get_storage_driver()
    try:
        data, _ = storage.read(record.stored_path)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File fisik tidak ditemukan di penyimpanan.")

    record.download_count += 1
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action_text=f"mengunduh {record.original_name}",
        )
    )
    db.commit()

    encoded_name = quote(record.original_name)
    return Response(
        content=data,
        media_type=record.mime_type or "application/octet-stream",
        headers={
            "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_name}",
        },
    )


@router.get("/{file_id}/preview")
def preview_file(
    file_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(FileRecord).filter(FileRecord.id == file_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Berkas tidak ditemukan.")
    if not _can_access_file(current_user, record):
        raise HTTPException(status_code=403, detail="Anda tidak memiliki akses ke berkas ini.")

    storage = get_storage_driver()
    try:
        data, _ = storage.read(record.stored_path)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File fisik tidak ditemukan di penyimpanan.")

    return Response(
        content=data,
        media_type=record.mime_type or "application/octet-stream",
        headers={
            "Content-Disposition": "inline",
        },
    )


@router.patch("/{file_id}/favorite")
def toggle_favorite(
    file_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(FileRecord).filter(FileRecord.id == file_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Berkas tidak ditemukan.")
    if not _can_access_file(current_user, record):
        raise HTTPException(status_code=403, detail="Akses ditolak.")
    record.is_favorite = not record.is_favorite
    db.commit()
    return {"id": record.id, "is_favorite": record.is_favorite}


@router.delete("/{file_id}")
def delete_file(
    file_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(FileRecord).filter(FileRecord.id == file_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Berkas tidak ditemukan.")

    if current_user.role != "administrator" and record.uploaded_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Karyawan hanya dapat menghapus berkas yang diunggahnya sendiri.",
        )

    storage = get_storage_driver()
    try:
        storage.delete(record.stored_path)
    except Exception:
        pass

    name = record.original_name
    db.delete(record)
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action_text=f"menghapus berkas {name}",
        )
    )
    db.commit()
    return {"deleted": True, "id": file_id}
