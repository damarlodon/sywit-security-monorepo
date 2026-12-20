from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: str
    password: str


class MFAVerifyRequest(BaseModel):
    mfa_token: str
    code: str = Field(..., min_length=6, max_length=6)


class CreateUserRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    department: str = Field(..., min_length=2, max_length=80)
    role: str = Field(default="karyawan")
    job_title: Optional[str] = Field(default="Staff Internal", max_length=120)
    extension: Optional[str] = Field(default="Ext. 105", max_length=40)
    location: Optional[str] = Field(default="Kantor Pusat, Lt. 4", max_length=120)


class UpdateUserRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=150)
    department: Optional[str] = Field(default=None, max_length=80)
    role: Optional[str] = None
    job_title: Optional[str] = Field(default=None, max_length=120)
    extension: Optional[str] = Field(default=None, max_length=40)
    location: Optional[str] = Field(default=None, max_length=120)


class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str = Field(..., min_length=6, max_length=128)


class ToggleMFARequest(BaseModel):
    enabled: bool


class MarkNotificationsReadRequest(BaseModel):
    notification_id: Optional[int] = None


class GenerateReportRequest(BaseModel):
    report_type: Optional[str] = "Laporan Penjualan Bulanan (Bulanan)"
    period: Optional[str] = "Desember 2026 (01 - 15 Des)"
    format: Optional[str] = "xlsx"
    include_breakdown: bool = True
