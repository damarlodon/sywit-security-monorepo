# Sywit Security Monorepo

Proyek keamanan aplikasi web **Sywit** yang terdiri dari aplikasi portal internal perusahaan (*System Under Test*) dan **Workbench Interaktif 3D (Three.js)** sebagai media pembelajaran & dokumentasi arsitektur.

## Komponen Utama

| Komponen | Deskripsi | Teknologi |
| :--- | :--- | :--- |
| **Portal Web Sywit** (`Web-sywit/`) | Aplikasi keuangan & berbagi berkas internal dengan dua mode keamanan: `vulnerable` dan `secure` (MFA TOTP, SQLi, Upload Validation, RBAC) | FastAPI, PostgreSQL 16 / SQLite, React 18, Vite, Tailwind, Chart.js |
| **Workbench Interaktif 3D** (`sywit-security-studio/`) | Visualisasi diorama garasi 3D real-time, simulasi skenario DDoS 1–5, lab TOTP RFC 6238, simulasi SQLi/RBAC, dan klinik insiden | React 19, TypeScript, Vite, Tailwind v4, Three.js |

## Cara Menjalankan

```bash
git clone https://github.com/damarlodon/sywit-security-monorepo.git
cd sywit-security-monorepo
```

### 1. Workbench Interaktif 3D
```bash
cd sywit-security-studio
npm install
./start.sh
# Buka http://localhost:5186/
```

### 2. Portal Web Sywit (Docker Compose)
```bash
cd Web-sywit
cp .env.example .env
# Isi nilai CHANGE_ME pada .env terlebih dahulu
docker compose up --build
# Buka http://localhost:8000
```

Panduan instalasi tanpa Docker dan opsi storage tersedia di [`Web-sywit/README.md`](./Web-sywit/README.md) serta [`sywit-security-studio/README.md`](./sywit-security-studio/README.md).

> **Catatan Keamanan:**  
> File `.env.example` hanya berisi placeholder (`CHANGE_ME`). Jangan pernah meng-commit file `.env` asli ke repositori publik.
