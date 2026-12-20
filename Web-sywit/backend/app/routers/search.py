from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..config import DATABASE_URL, SECURITY_MODE
from ..database import get_db
from ..models import User
from ..security import get_current_user

router = APIRouter(prefix="/api/search", tags=["Global Search"])


@router.get("")
def global_search(
    q: str = Query(default="", description="Kata kunci pencarian global"),
    department: str = Query(default="Semua"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    keyword = q or ""
    dept_filter = department if department and department not in ("Semua", "Semua Berkas") else ""
    is_sqlite = DATABASE_URL.startswith("sqlite")
    like_op = "LIKE" if is_sqlite else "ILIKE"

    file_results = []
    user_results = []
    report_results = []
    sql_error = None
    query_preview = None

    if SECURITY_MODE == "vulnerable":
        # INTENTIONALLY VULNERABLE: Raw SQL string interpolation for Red Team SQLi lab
        dept_clause_files = f" AND department = '{dept_filter}'" if dept_filter else ""
        dept_clause_users = f" AND department = '{dept_filter}'" if dept_filter else ""

        raw_file_sql = (
            f"SELECT id, original_name, department, access_level, file_size_kb, status "
            f"FROM files WHERE original_name {like_op} '%{keyword}%'{dept_clause_files} LIMIT 30"
        )
        raw_user_sql = (
            f"SELECT id, full_name, email, department, role "
            f"FROM users WHERE (full_name {like_op} '%{keyword}%' "
            f"OR email {like_op} '%{keyword}%' "
            f"OR department {like_op} '%{keyword}%'){dept_clause_users} LIMIT 30"
        )
        raw_report_sql = (
            f"SELECT id, month, department, category, revenue_idr "
            f"FROM sales_records WHERE (month {like_op} '%{keyword}%' "
            f"OR department {like_op} '%{keyword}%' "
            f"OR category {like_op} '%{keyword}%'){dept_clause_files} LIMIT 20"
        )
        query_preview = raw_file_sql

        try:
            rows = db.execute(text(raw_file_sql)).fetchall()
            for r in rows:
                file_results.append(
                    {
                        "id": r[0],
                        "original_name": r[1],
                        "department": r[2],
                        "access_level": r[3],
                        "file_size_kb": r[4],
                        "status": r[5],
                    }
                )
        except Exception as exc:
            sql_error = str(exc)

        try:
            rows = db.execute(text(raw_user_sql)).fetchall()
            for r in rows:
                user_results.append(
                    {
                        "id": r[0],
                        "full_name": r[1],
                        "email": r[2],
                        "department": r[3],
                        "role": r[4],
                    }
                )
        except Exception as exc:
            if not sql_error:
                sql_error = str(exc)

        try:
            rows = db.execute(text(raw_report_sql)).fetchall()
            for r in rows:
                report_results.append(
                    {
                        "id": r[0],
                        "month": r[1],
                        "department": r[2],
                        "category": r[3],
                        "revenue_idr": int(r[4]) if r[4] is not None else 0,
                    }
                )
        except Exception as exc:
            if not sql_error:
                sql_error = str(exc)
    else:
        # SECURE MODE: Strictly parameterized queries (immune to SQL Injection)
        params = {"q": f"%{keyword}%"}
        dept_sql = ""
        if dept_filter:
            dept_sql = " AND department = :dept"
            params["dept"] = dept_filter

        file_stmt = text(
            f"SELECT id, original_name, department, access_level, file_size_kb, status "
            f"FROM files WHERE original_name {like_op} :q{dept_sql} LIMIT 30"
        )
        rows = db.execute(file_stmt, params).fetchall()
        for r in rows:
            # Enforce RBAC in secure mode for files too
            access_level = r[3]
            dept = r[2]
            if current_user.role != "administrator":
                if access_level == "terbatas_manajemen":
                    continue
                if access_level == "hanya_departemen" and dept != current_user.department:
                    continue
            file_results.append(
                {
                    "id": r[0],
                    "original_name": r[1],
                    "department": dept,
                    "access_level": access_level,
                    "file_size_kb": r[4],
                    "status": r[5],
                }
            )

        user_stmt = text(
            f"SELECT id, full_name, email, department, role "
            f"FROM users WHERE (full_name {like_op} :q "
            f"OR email {like_op} :q OR department {like_op} :q){dept_sql} LIMIT 30"
        )
        rows = db.execute(user_stmt, params).fetchall()
        for r in rows:
            user_results.append(
                {
                    "id": r[0],
                    "full_name": r[1],
                    "email": r[2],
                    "department": r[3],
                    "role": r[4],
                }
            )

        report_stmt = text(
            f"SELECT id, month, department, category, revenue_idr "
            f"FROM sales_records WHERE (month {like_op} :q "
            f"OR department {like_op} :q OR category {like_op} :q){dept_sql} LIMIT 20"
        )
        rows = db.execute(report_stmt, params).fetchall()
        for r in rows:
            report_results.append(
                {
                    "id": r[0],
                    "month": r[1],
                    "department": r[2],
                    "category": r[3],
                    "revenue_idr": int(r[4]) if r[4] is not None else 0,
                }
            )

    response = {
        "query": keyword,
        "department": dept_filter or "Semua",
        "security_mode": SECURITY_MODE,
        "counts": {
            "files": len(file_results),
            "users": len(user_results),
            "reports": len(report_results),
            "total": len(file_results) + len(user_results) + len(report_results),
        },
        "files": file_results,
        "users": user_results,
        "reports": report_results,
    }
    if SECURITY_MODE == "vulnerable":
        if sql_error:
            response["sql_error"] = sql_error
        response["query_preview"] = query_preview
    return response
