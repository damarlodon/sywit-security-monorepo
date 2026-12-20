import hashlib
import math
import time
from collections import defaultdict, deque
from typing import Dict

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from ..config import REPORT_RATE_LIMIT_MAX, REPORT_RATE_LIMIT_WINDOW_SEC, SECURITY_MODE
from ..database import get_db
from ..models import ActivityLog, FileRecord, Notification, SalesRecord, User
from ..schemas import GenerateReportRequest
from ..security import get_current_user

router = APIRouter(prefix="/api/reports", tags=["Sales Reports"])

# In-memory sliding window rate limiter used ONLY when SECURITY_MODE=secure
_rate_buckets: Dict[str, deque] = defaultdict(deque)
MONTH_ORDER = ["Jul", "Agu", "Sep", "Okt", "Nov", "Des"]


def _check_rate_limit(client_ip: str) -> None:
    now = time.time()
    bucket = _rate_buckets[client_ip]
    while bucket and now - bucket[0] > REPORT_RATE_LIMIT_WINDOW_SEC:
        bucket.popleft()
    if len(bucket) >= REPORT_RATE_LIMIT_MAX:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                f"Terlalu banyak permintaan generator laporan ({REPORT_RATE_LIMIT_MAX}/menit). "
                "Rate limiting aktif dalam SECURITY_MODE=secure."
            ),
        )
    bucket.append(now)


@router.get("/summary")
def report_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    records = db.query(SalesRecord).all()
    monthly_totals = {m: 0 for m in MONTH_ORDER}
    monthly_targets = {m: 0 for m in MONTH_ORDER}
    category_totals: Dict[str, int] = defaultdict(int)

    for r in records:
        if r.month in monthly_totals:
            monthly_totals[r.month] += r.revenue_idr
            monthly_targets[r.month] += r.target_idr
        category_totals[r.category] += r.revenue_idr

    total_all = sum(monthly_totals.values()) or 1
    q4_total = monthly_totals["Okt"] + monthly_totals["Nov"] + monthly_totals["Des"]
    des_total = monthly_totals["Des"]
    des_count = max(1, len([r for r in records if r.month == "Des"]))

    trend = [
        {
            "month": m,
            "revenue_idr": monthly_totals[m],
            "target_idr": monthly_targets[m],
            "revenue_m": round(monthly_totals[m] / 1_000_000, 1),
            "target_m": round(monthly_targets[m] / 1_000_000, 1),
        }
        for m in MONTH_ORDER
    ]

    palette = {
        "Produk Utama": "#2563EB",
        "Layanan & Jasa": "#0EA5E9",
        "Kemitraan B2B": "#10B981",
        "Lisensi & Lainnya": "#F59E0B",
    }
    cat_sum = sum(category_totals.values()) or 1
    categories = [
        {
            "name": name,
            "value_idr": val,
            "value_m": round(val / 1_000_000, 1),
            "percent": round((val / cat_sum) * 100),
            "color": palette.get(name, "#64748B"),
        }
        for name, val in sorted(category_totals.items(), key=lambda kv: kv[1], reverse=True)
    ]

    report_files = (
        db.query(FileRecord)
        .filter(
            (FileRecord.department == "Keuangan")
            | (FileRecord.original_name.ilike("%laporan%"))
            | (FileRecord.original_name.ilike("%audit%"))
        )
        .order_by(FileRecord.created_at.desc())
        .limit(10)
        .all()
    )

    activities = (
        db.query(ActivityLog)
        .order_by(ActivityLog.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "security_mode": SECURITY_MODE,
        "total_records": len(records),
        "kpis": {
            "total_omzet_q4": int(q4_total),
            "sales_december": int(des_total),
            "avg_transaction": int(des_total / des_count),
            "reports_available": max(len(report_files), 4),
            "december_tx_count": des_count,
            "target_achievement_pct": round(
                (des_total / (monthly_targets["Des"] or 1)) * 100, 1
            ),
            "peak_month": max(trend, key=lambda t: t["revenue_idr"])["month"],
        },
        "trend": trend,
        "categories": categories,
        "report_files": [
            {
                "id": f.id,
                "original_name": f.original_name,
                "mime_type": f.mime_type,
                "file_size_kb": f.file_size_kb,
                "department": f.department,
                "status": f.status,
                "uploaded_by_name": f.uploader.full_name if f.uploader else "Sistem",
                "created_at": f.created_at.isoformat() if f.created_at else None,
            }
            for f in report_files
        ],
        "activities": [
            {
                "id": a.id,
                "user_name": a.user.full_name if a.user else "Sistem",
                "action_text": a.action_text,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
            for a in activities
        ],
        "total_revenue_all": total_all,
    }


@router.post("/generate")
def generate_heavy_report(
    request: Request,
    payload: GenerateReportRequest = GenerateReportRequest(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Intentionally CPU & memory intensive endpoint aggregating 2,000+ sales_records.
    Acts as the primary DDoS / stress-testing target in SECURITY_MODE=vulnerable.
    Protected by sliding-window rate limiting in SECURITY_MODE=secure.
    """
    if SECURITY_MODE == "secure":
        client_ip = request.client.host if request.client else "unknown"
        _check_rate_limit(client_ip)

    start_time = time.perf_counter()

    # Heavy aggregation over all 2,000+ sales_records rows
    records = db.query(SalesRecord).all()
    by_dept: Dict[str, list] = defaultdict(list)
    by_month: Dict[str, int] = defaultdict(int)
    checksum = hashlib.sha256()

    for r in records:
        by_dept[r.department].append(r.revenue_idr)
        by_month[r.month] += r.revenue_idr
        # Deliberate CPU load to amplify DDoS impact in the constrained 0.50 CPU / 256MB container
        blob = f"{r.id}:{r.month}:{r.department}:{r.category}:{r.revenue_idr}:{r.target_idr}".encode("utf-8")
        for _ in range(18):
            checksum.update(blob)
        _ = math.sqrt(abs(r.revenue_idr) + 1) * math.log1p(abs(r.target_idr) + 1)

    department_breakdown = []
    for dept, values in sorted(by_dept.items()):
        sorted_vals = sorted(values)
        n = len(sorted_vals)
        mean = sum(sorted_vals) / n if n else 0
        variance = sum((v - mean) ** 2 for v in sorted_vals) / n if n else 0
        p90 = sorted_vals[int(n * 0.9)] if n else 0
        department_breakdown.append(
            {
                "department": dept,
                "row_count": n,
                "total_revenue_idr": sum(sorted_vals),
                "average_idr": round(mean),
                "std_dev_idr": round(math.sqrt(variance)),
                "p90_idr": p90,
            }
        )

    elapsed_ms = round((time.perf_counter() - start_time) * 1000, 1)

    db.add(
        ActivityLog(
            user_id=current_user.id,
            action_text=f"men-generate laporan lengkap ({len(records)} baris, {elapsed_ms} ms)",
        )
    )
    db.add(
        Notification(
            user_id=current_user.id,
            title="Laporan Lengkap Selesai Dikompilasi",
            message=(
                f"{payload.report_type} ({payload.period}) berhasil diproses dari "
                f"{len(records)} baris data dalam {elapsed_ms} ms."
            ),
            type="report_ready",
            is_read=False,
        )
    )
    db.commit()

    return {
        "status": "completed",
        "security_mode": SECURITY_MODE,
        "report_type": payload.report_type,
        "period": payload.period,
        "format": payload.format,
        "rows_processed": len(records),
        "processing_time_ms": elapsed_ms,
        "integrity_digest": checksum.hexdigest()[:24],
        "monthly_totals": dict(by_month),
        "department_breakdown": department_breakdown if payload.include_breakdown else [],
    }
