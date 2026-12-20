from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    BigInteger,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    department = Column(String(80), nullable=False, index=True)
    job_title = Column(String(120), nullable=False, default="Staff Internal")
    extension = Column(String(40), nullable=False, default="Ext. 101")
    location = Column(String(120), nullable=False, default="Kantor Pusat, Lt. 4")
    role = Column(String(30), nullable=False, default="karyawan")  # administrator | karyawan
    totp_secret = Column(String(64), nullable=False)
    is_mfa_enabled = Column(Boolean, default=True, nullable=False)
    mfa_enrolled = Column(Boolean, default=False, nullable=False)
    last_totp_step = Column(BigInteger, nullable=True)
    is_online = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    files = relationship("FileRecord", back_populates="uploader")
    activities = relationship("ActivityLog", back_populates="user")


class FileRecord(Base):
    __tablename__ = "files"

    id = Column(Integer, primary_key=True, index=True)
    original_name = Column(String(255), nullable=False, index=True)
    stored_path = Column(String(512), nullable=False)
    mime_type = Column(String(120), nullable=False, default="application/octet-stream")
    file_size_kb = Column(Integer, nullable=False, default=1)
    department = Column(String(80), nullable=False, index=True)
    folder_name = Column(String(120), nullable=False, default="Umum")
    access_level = Column(String(40), nullable=False, default="semua_karyawan")
    # semua_karyawan | hanya_departemen | terbatas_manajemen
    status = Column(String(40), nullable=False, default="Selesai")
    sha256_hash = Column(String(64), nullable=True)
    download_count = Column(Integer, nullable=False, default=0)
    is_favorite = Column(Boolean, default=False, nullable=False)
    uploaded_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    uploader = relationship("User", back_populates="files")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    title = Column(String(160), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(40), nullable=False, default="file_upload")
    # file_upload | account_created | report_ready | security
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action_text = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="activities")


class SalesRecord(Base):
    __tablename__ = "sales_records"

    id = Column(Integer, primary_key=True, index=True)
    month = Column(String(30), nullable=False, index=True)
    quarter = Column(String(10), nullable=False, default="Q4")
    category = Column(String(60), nullable=False, default="Produk Utama")
    department = Column(String(80), nullable=False, index=True)
    revenue_idr = Column(BigInteger, nullable=False, default=0)
    target_idr = Column(BigInteger, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class SecurityAuditLog(Base):
    """ISO/IEC 27001:2022 A.8.15 — Security audit trail."""
    __tablename__ = "security_audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    actor_email = Column(String(150), nullable=False, default="anonymous", index=True)
    ip_address = Column(String(64), nullable=False, default="unknown")
    event_type = Column(String(64), nullable=False, index=True)
    severity = Column(String(20), nullable=False, default="info", index=True)  # info | warn | critical
    status = Column(String(20), nullable=False, default="success", index=True)  # success | blocked | failed
    detail = Column(Text, nullable=False, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
