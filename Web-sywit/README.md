# Sywit — Portal Keuangan & Data Internal Perusahaan

Aplikasi web internal perusahaan (*System Under Test*) untuk laboratorium Keamanan Sistem Informasi (MFA, SQL Injection, DDoS, RBAC) dengan dua mode keamanan: `vulnerable` (Red Team) dan `secure` (Blue Team).

## Akun Demo Seed Otomatis (Khusus Lab Lokal)

| Peran | Nama | Email | Password | Departemen |
| :--- | :--- | :--- | :--- | :--- |
| **Administrator** | Damar N. | `damar@sywit.id` | `AdminSywit2026!` | Keuangan |
| Karyawan | Budi Santoso | `budi@sywit.id` | `SywitStaff2026!` | R&D |
| Karyawan | Siti Rahma | `siti@sywit.id` | `SywitStaff2026!` | Keuangan |
| Karyawan | Andi Pratama | `andi@sywit.id` | `SywitStaff2026!` | Operasional |
| Karyawan | Dewi Lestari | `dewi@sywit.id` | `SywitStaff2026!` | SDM |

* **TOTP Secret Demo Administrator:** dikonfigurasi pada `backend/app/seed.py` *(khusus pengujian lokal; wajib dirotasi di lingkungan produksi)*.
* Seed otomatis mencakup **4 berkas dummy** (`.csv`, `.pdf`, `.pdf`, `.png`) dan **2.000 baris `sales_records`**.

## Menjalankan dengan Docker Compose

Dari direktori folder ini:

```bash
cp .env.example .env
docker compose up --build
```

* Web UI & API: `http://localhost:8000`
* Resource limit container `sywit-web`: `cpus: 0.50`, `memory: 256M`.
* Untuk mode mitigasi (Blue Team): ubah `SECURITY_MODE=secure` pada `.env`, lalu jalankan `docker compose up -d`.

## Menjalankan Secara Lokal Tanpa Docker

### 1. Backend (FastAPI)
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
# Default lokal menggunakan SQLite (sywit.db) jika DATABASE_URL tidak di-set
SECURITY_MODE=vulnerable uvicorn backend.app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:5173`. Untuk build satu server, jalankan `npm run build` lalu akses `http://localhost:8000`.

## Switch Storage ke Azure Blob Storage

Atur environment variable berikut pada `.env`:

```env
STORAGE_DRIVER=azure_blob
AZURE_STORAGE_CONNECTION_STRING="DefaultEndpointsProtocol=https;..."
AZURE_STORAGE_CONTAINER=sywit-files
```

## Ringkasan Mode Keamanan (`SECURITY_MODE`)

| Fitur / Endpoint | `SECURITY_MODE=vulnerable` | `SECURITY_MODE=secure` |
| --- | --- | --- |
| `POST /api/auth/login` | Bypass MFA, langsung masuk Dashboard | Wajib verifikasi 6-digit TOTP (`POST /api/auth/mfa/verify`) |
| `GET /api/search?q=...` | Interpolasi SQL mentah (rentan SQLi) | Parameterized query + filter RBAC |
| `POST /api/files/upload` | Validasi longgar | Allowlist ekstensi, batas 10MB, nama file UUID |
| `POST /api/reports/generate` | Tanpa rate limit (target uji beban DDoS) | Sliding-window rate limiter (`429 Too Many Requests`) |
