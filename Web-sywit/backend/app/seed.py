import io
import os
import random
from datetime import datetime, timedelta, timezone

from PIL import Image, ImageDraw
from sqlalchemy.orm import Session

from .config import LOCAL_UPLOAD_DIR
from .models import ActivityLog, FileRecord, Notification, SalesRecord, User
from .security import generate_totp_secret, hash_password


def _make_simple_pdf(title: str, lines: list[str]) -> bytes:
    """Create a valid minimal single-page PDF viewable in browsers."""
    def esc(text: str) -> str:
        return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")

    commands = [
        "BT",
        "/F1 18 Tf",
        "50 760 Td",
        f"({esc(title)}) Tj",
        "/F1 11 Tf",
        "0 -28 Td",
    ]
    for line in lines:
        commands.append(f"({esc(line)}) Tj")
        commands.append("0 -18 Td")
    commands.append("ET")
    stream = "\n".join(commands).encode("latin-1", errors="replace")

    objects = [
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        b"3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj\n",
        b"4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
        f"5 0 obj << /Length {len(stream)} >> stream\n".encode("ascii")
        + stream
        + b"\nendstream endobj\n",
    ]

    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(pdf))
        pdf.extend(obj)
    xref_pos = len(pdf)
    pdf.extend(f"xref\n0 {len(offsets)}\n".encode("ascii"))
    pdf.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        pdf.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    pdf.extend(
        f"trailer << /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode(
            "ascii"
        )
    )
    return bytes(pdf)


def _make_sample_png(title: str, subtitle: str) -> bytes:
    img = Image.new("RGB", (960, 540), color=(239, 246, 255))
    draw = ImageDraw.Draw(img)
    # Header bar
    draw.rectangle([(0, 0), (960, 88)], fill=(37, 99, 235))
    draw.text((40, 26), "SYWIT  |  Arsip Dokumentasi Lapangan", fill=(255, 255, 255))
    # Stylized building/site blocks
    draw.rounded_rectangle([(60, 130), (900, 460)], radius=18, fill=(255, 255, 255), outline=(219, 234, 254), width=3)
    draw.rectangle([(100, 220), (260, 420)], fill=(191, 219, 254))
    draw.rectangle([(290, 180), (470, 420)], fill=(96, 165, 250))
    draw.rectangle([(500, 250), (680, 420)], fill=(59, 130, 246))
    draw.rectangle([(710, 210), (860, 420)], fill=(147, 197, 253))
    draw.text((100, 148), title, fill=(15, 23, 42))
    draw.text((100, 478), subtitle, fill=(71, 85, 105))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _ensure_local_seed_file(filename: str, content: bytes) -> str:
    LOCAL_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    path = LOCAL_UPLOAD_DIR / filename
    if not path.exists():
        path.write_bytes(content)
    return filename


def seed_database(db: Session) -> None:
    now = datetime.now(timezone.utc)

    if db.query(User).count() == 0:
        users = [
            User(
                full_name="Damar N.",
                email=os.getenv("SEED_ADMIN_EMAIL", "damar@sywit.id"),
                password_hash=hash_password(os.getenv("SEED_ADMIN_PASSWORD", "AdminSywit2026!")),
                department="Keuangan",
                job_title="Lead Administrator",
                extension="Ext. 100",
                location="Kantor Pusat, Lt. 6",
                role="administrator",
                totp_secret=os.getenv("SEED_ADMIN_TOTP_SECRET", "JBSWY3DPEHPK3PXP"),
                is_mfa_enabled=True,
                mfa_enrolled=os.getenv("SEED_ADMIN_MFA_ENROLLED", "true").strip().lower() in ("1", "true", "yes"),
                is_online=True,
                created_at=now - timedelta(days=320),
            ),
            User(
                full_name="Budi Santoso",
                email="budi@sywit.id",
                password_hash=hash_password(os.getenv("SEED_STAFF_PASSWORD", "SywitStaff2026!")),
                department="R&D",
                job_title="Product Researcher",
                extension="Ext. 204",
                location="Kantor Pusat, Lt. 4",
                role="karyawan",
                totp_secret=generate_totp_secret(),
                is_mfa_enabled=True,
                mfa_enrolled=True,
                is_online=True,
                created_at=now - timedelta(days=275),
            ),
            User(
                full_name="Siti Rahma",
                email="siti@sywit.id",
                password_hash=hash_password(os.getenv("SEED_STAFF_PASSWORD", "SywitStaff2026!")),
                department="Keuangan",
                job_title="Financial Analyst",
                extension="Ext. 212",
                location="Kantor Pusat, Lt. 5",
                role="karyawan",
                totp_secret=generate_totp_secret(),
                is_mfa_enabled=True,
                mfa_enrolled=True,
                is_online=True,
                created_at=now - timedelta(days=240),
            ),
            User(
                full_name="Andi Pratama",
                email="andi@sywit.id",
                password_hash=hash_password(os.getenv("SEED_STAFF_PASSWORD", "SywitStaff2026!")),
                department="Operasional",
                job_title="Operations Lead",
                extension="Ext. 308",
                location="Kantor Pusat, Lt. 3",
                role="karyawan",
                totp_secret=generate_totp_secret(),
                is_mfa_enabled=True,
                mfa_enrolled=True,
                is_online=True,
                created_at=now - timedelta(days=190),
            ),
            User(
                full_name="Dewi Lestari",
                email="dewi@sywit.id",
                password_hash=hash_password(os.getenv("SEED_STAFF_PASSWORD", "SywitStaff2026!")),
                department="SDM",
                job_title="HR Specialist",
                extension="Ext. 115",
                location="Kantor Pusat, Lt. 2",
                role="karyawan",
                totp_secret=generate_totp_secret(),
                is_mfa_enabled=True,
                mfa_enrolled=True,
                is_online=False,
                created_at=now - timedelta(days=165),
            ),
        ]
        db.add_all(users)
        db.commit()

    damar = db.query(User).filter(User.email == "damar@sywit.id").first()
    budi = db.query(User).filter(User.email == "budi@sywit.id").first()
    siti = db.query(User).filter(User.email == "siti@sywit.id").first()
    andi = db.query(User).filter(User.email == "andi@sywit.id").first()
    dewi = db.query(User).filter(User.email == "dewi@sywit.id").first()

    if db.query(FileRecord).count() == 0:
        csv_bytes = (
            "Tanggal,Departemen,Kategori,Revenue_IDR,Target_IDR,Status\n"
            "2026-12-01,Keuangan,Produk Utama,162800000,150000000,Selesai\n"
            "2026-12-05,Operasional,Layanan & Jasa,120000000,115000000,Selesai\n"
            "2026-12-10,R&D,Kemitraan B2B,94200000,90000000,Terverifikasi\n"
            "2026-12-15,Keuangan,Lisensi & Lainnya,51500000,50000000,Selesai\n"
        ).encode("utf-8")

        pdf_bytes = _make_simple_pdf(
            "Pedoman Kerja Internal Sywit 2026",
            [
                "Dokumen Resmi - Portal Keuangan & Data Internal",
                "1. Seluruh berkas finansial bersifat rahasia dan wajib diberi label akses.",
                "2. Karyawan wajib mengaktifkan autentikasi dua faktor (MFA / TOTP).",
                "3. Penyimpanan data terintegrasi dengan PostgreSQL dan hybrid object storage.",
                "4. Segera laporkan kendala akses atau anomali data ke Administrator.",
            ],
        )

        audit_pdf_bytes = _make_simple_pdf(
            "Laporan Audit Internal Keuangan 2026",
            [
                "Klasifikasi: Terbatas (Manajemen)",
                "Periode Audit: Kuartal III - Kuartal IV 2026",
                "Total Omzet Q4: Rp 1.284.500.000 (+12.4% vs Q3)",
                "Penjualan Desember: Rp 428.500.000 (928 transaksi berhasil)",
                "Status Verifikasi: Terverifikasi oleh Divisi Keuangan",
            ],
        )

        photo_bytes = _make_sample_png(
            "Foto Kunjungan Klien - Bandung",
            "Dokumentasi Lapangan • Operasional • 12 Des 2026",
        )

        f1_path = _ensure_local_seed_file("seed_laporan_penjualan_des2026.csv", csv_bytes)
        f2_path = _ensure_local_seed_file("seed_pedoman_kerja_2026.pdf", pdf_bytes)
        f3_path = _ensure_local_seed_file("seed_laporan_audit_2026.pdf", audit_pdf_bytes)
        f4_path = _ensure_local_seed_file("seed_foto_kunjungan_bandung.png", photo_bytes)

        seeded_files = [
            FileRecord(
                original_name="Laporan_Penjualan_Desember_2026.csv",
                stored_path=f1_path,
                mime_type="text/csv",
                file_size_kb=428,
                department="Keuangan",
                folder_name="Laporan Penjualan & Keuangan Q4",
                access_level="semua_karyawan",
                status="Selesai",
                download_count=12,
                is_favorite=True,
                uploaded_by=damar.id if damar else None,
                created_at=now - timedelta(days=1),
            ),
            FileRecord(
                original_name="Pedoman_Kerja_Internal_2026.pdf",
                stored_path=f2_path,
                mime_type="application/pdf",
                file_size_kb=2140,
                department="SDM",
                folder_name="Dokumen & Kebijakan Internal",
                access_level="semua_karyawan",
                status="Terverifikasi",
                download_count=34,
                is_favorite=True,
                uploaded_by=dewi.id if dewi else None,
                created_at=now - timedelta(days=3),
            ),
            FileRecord(
                original_name="Laporan_Audit_Internal_2026.pdf",
                stored_path=f3_path,
                mime_type="application/pdf",
                file_size_kb=1280,
                department="Keuangan",
                folder_name="Laporan Penjualan & Keuangan Q4",
                access_level="terbatas_manajemen",
                status="Terverifikasi",
                download_count=6,
                is_favorite=False,
                uploaded_by=siti.id if siti else None,
                created_at=now - timedelta(days=5),
            ),
            FileRecord(
                original_name="Foto_Kunjungan_Klien_Bandung.png",
                stored_path=f4_path,
                mime_type="image/png",
                file_size_kb=840,
                department="Operasional",
                folder_name="Arsip Media & Foto Lapangan",
                access_level="hanya_departemen",
                status="Selesai",
                download_count=19,
                is_favorite=False,
                uploaded_by=andi.id if andi else None,
                created_at=now - timedelta(days=6),
            ),
        ]
        db.add_all(seeded_files)
        db.commit()

    if db.query(ActivityLog).count() == 0:
        logs = [
            ActivityLog(
                user_id=budi.id if budi else None,
                action_text="mengunggah Riset_Produk_Q4.pdf ke folder #rnd",
                created_at=now - timedelta(minutes=2),
            ),
            ActivityLog(
                user_id=siti.id if siti else None,
                action_text="membagikan tautan Laporan_Audit_Internal_2026.pdf ke Tim Manajemen",
                created_at=now - timedelta(minutes=12),
            ),
            ActivityLog(
                user_id=andi.id if andi else None,
                action_text="memperbarui hak akses Foto_Kunjungan_Klien_Bandung.png",
                created_at=now - timedelta(minutes=25),
            ),
            ActivityLog(
                user_id=dewi.id if dewi else None,
                action_text="mengunduh Pedoman_Kerja_Internal_2026.pdf",
                created_at=now - timedelta(minutes=45),
            ),
            ActivityLog(
                user_id=damar.id if damar else None,
                action_text="menerbitkan Laporan_Penjualan_Desember_2026.csv",
                created_at=now - timedelta(hours=2),
            ),
        ]
        db.add_all(logs)
        db.commit()

    if db.query(Notification).count() == 0:
        notifs = [
            Notification(
                user_id=None,
                title="Berkas Baru Diunggah",
                message="Siti Rahma mengunggah Laporan_Audit_Internal_2026.pdf (Terbatas Manajemen).",
                type="file_upload",
                is_read=False,
                created_at=now - timedelta(minutes=10),
            ),
            Notification(
                user_id=None,
                title="Laporan Kuartalan Siap",
                message="Rekapitulasi penjualan Q4 berhasil diperbarui dan siap ditinjau.",
                type="report_ready",
                is_read=False,
                created_at=now - timedelta(minutes=38),
            ),
            Notification(
                user_id=None,
                title="Status Keamanan Portal",
                message="Kebijakan autentikasi MFA TOTP aktif untuk seluruh akun Administrator.",
                type="security",
                is_read=False,
                created_at=now - timedelta(hours=2),
            ),
        ]
        db.add_all(notifs)
        db.commit()

    existing_sales = db.query(SalesRecord).count()
    if existing_sales < 2000:
        rng = random.Random(2026)
        months = [
            ("Jul", "Q3", 320_000_000),
            ("Agu", "Q3", 345_000_000),
            ("Sep", "Q3", 500_000_000),
            ("Okt", "Q4", 405_000_000),
            ("Nov", "Q4", 415_000_000),
            ("Des", "Q4", 428_500_000),
        ]
        departments = ["Keuangan", "Operasional", "R&D", "SDM"]
        categories = [
            ("Produk Utama", 0.38),
            ("Layanan & Jasa", 0.28),
            ("Kemitraan B2B", 0.22),
            ("Lisensi & Lainnya", 0.12),
        ]
        cat_names = [c[0] for c in categories]
        cat_weights = [c[1] for c in categories]

        needed = 2000 - existing_sales
        batch = []
        for i in range(needed):
            month_name, quarter, base_total = months[i % len(months)]
            dept = departments[rng.randrange(len(departments))]
            category = rng.choices(cat_names, weights=cat_weights, k=1)[0]
            avg_row = base_total // 334
            revenue = max(120_000, int(avg_row * rng.uniform(0.65, 1.38)))
            target = max(100_000, int(revenue * rng.uniform(0.84, 1.06)))
            batch.append(
                SalesRecord(
                    month=month_name,
                    quarter=quarter,
                    category=category,
                    department=dept,
                    revenue_idr=revenue,
                    target_idr=target,
                    created_at=now - timedelta(days=rng.randint(1, 180)),
                )
            )
        db.bulk_save_objects(batch)
        db.commit()
