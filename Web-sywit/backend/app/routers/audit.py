import csv
import io
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import SecurityAuditLog, User
from ..security import require_admin

router = APIRouter(prefix="/api/admin/audit-logs", tags=["Security Audit Log"])


def _apply_filters(
    query,
    event_type: Optional[str],
    status_filter: Optional[str],
    severity: Optional[str],
    search: Optional[str],
):
    if event_type and event_type != "ALL":
        query = query.filter(SecurityAuditLog.event_type == event_type)
    if status_filter and status_filter != "ALL":
        query = query.filter(SecurityAuditLog.status == status_filter)
    if severity and severity != "ALL":
        query = query.filter(SecurityAuditLog.severity == severity)
    if search and search.strip():
        kw = f"%{search.strip()}%"
        query = query.filter(
            (SecurityAuditLog.actor_email.ilike(kw))
            | (SecurityAuditLog.ip_address.ilike(kw))
            | (SecurityAuditLog.detail.ilike(kw))
            | (SecurityAuditLog.event_type.ilike(kw))
        )
    return query


@router.get("")
def list_audit_logs(
    event_type: Optional[str] = Query(default="ALL"),
    status_filter: Optional[str] = Query(default="ALL", alias="status"),
    severity: Optional[str] = Query(default="ALL"),
    search: Optional[str] = Query(default=None),
    limit: int = Query(default=150, ge=1, le=500),
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    all_q = db.query(SecurityAuditLog)
    total_events = all_q.count()
    blocked_count = all_q.filter(SecurityAuditLog.status == "blocked").count()
    failed_count = all_q.filter(SecurityAuditLog.status == "failed").count()
    since_24h = datetime.now(timezone.utc) - timedelta(hours=24)
    last_24h_count = all_q.filter(SecurityAuditLog.created_at >= since_24h).count()

    distinct_types = [
        r[0]
        for r in db.query(SecurityAuditLog.event_type).distinct().order_by(SecurityAuditLog.event_type.asc()).all()
    ]

    filtered = _apply_filters(db.query(SecurityAuditLog), event_type, status_filter, severity, search)
    rows = filtered.order_by(SecurityAuditLog.created_at.desc(), SecurityAuditLog.id.desc()).limit(limit).all()

    return {
        "logs": [
            {
                "id": r.id,
                "user_id": r.user_id,
                "actor_email": r.actor_email,
                "ip_address": r.ip_address,
                "event_type": r.event_type,
                "severity": r.severity,
                "status": r.status,
                "detail": r.detail,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ],
        "event_types": distinct_types,
        "stats": {
            "total_events": total_events,
            "blocked_count": blocked_count,
            "failed_count": failed_count,
            "last_24h_count": last_24h_count,
        },
    }


@router.get("/export")
def export_audit_logs_csv(
    event_type: Optional[str] = Query(default="ALL"),
    status_filter: Optional[str] = Query(default="ALL", alias="status"),
    severity: Optional[str] = Query(default="ALL"),
    search: Optional[str] = Query(default=None),
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    filtered = _apply_filters(db.query(SecurityAuditLog), event_type, status_filter, severity, search)
    rows = filtered.order_by(SecurityAuditLog.created_at.desc(), SecurityAuditLog.id.desc()).limit(2000).all()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["ID", "Waktu (UTC)", "Event", "Severity", "Status", "Aktor/Email", "IP", "Detail"])
    for r in rows:
        writer.writerow([
            r.id,
            r.created_at.isoformat() if r.created_at else "",
            r.event_type,
            r.severity,
            r.status,
            r.actor_email,
            r.ip_address,
            r.detail,
        ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="sywit-security-audit.csv"'},
    )
