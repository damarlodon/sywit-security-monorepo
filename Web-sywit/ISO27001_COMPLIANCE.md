# Dokumen Keselarasan ISO/IEC 27001:2022 — Sistem Sywit

Dokumen ini memetakan **kontrol teknis, operasional, dan tata kelola** pada portal **Sywit (`Web-sywit`)** dan lingkungan server/gateway terhadap **ISO/IEC 27001:2022 (Annex A)**.

> **Catatan:** Sistem ini dirancang **selaras (*aligned*) dengan kontrol ISO/IEC 27001:2022** sebagai standar praktik terbaik & bahan evaluasi/audit. Sertifikat resmi ISO 27001 hanya diterbitkan melalui audit eksternal oleh lembaga sertifikasi terakreditasi bagi organisasi.

---

## 1. Statement of Applicability (SoA) — Kontrol Annex A

| Kode Kontrol | Nama Kontrol | Status | Bukti Implementasi |
| :--- | :--- | :---: | :--- |
| **A.5.9** | Inventarisasi Aset Informasi | Implemented | Peta topologi 3D & kontrak jaringan terpusat di `sywit-security-studio/src/data/architecture.ts`. |
| **A.5.15** | Kontrol Akses (RBAC) | Implemented | Isolasi 4 departemen (`Keuangan`, `SDM`, `Operasional`, `R&D`) & `require_admin` pada endpoint sensitif (`files.py`, `users.py`, `audit.py`). |
| **A.5.18** | Hak Akses & Idle Timeout | Implemented | Logout otomatis saat idle (`SESSION_IDLE_TIMEOUT_MIN=15`, peringatan 1 menit sebelumnya) di `App.jsx`. |
| **A.5.24** | Perencanaan Manajemen Insiden | Implemented | SOP insiden di Bagian 3 dokumen ini + simulasi pemulihan di tab `Klinik Insiden`. |
| **A.8.5** | Autentikasi Aman | Implemented | MFA TOTP RFC 6238 **Opsi B** (*first-time self-enrollment*, QR terkunci `403` pasca daftar), kebijakan password kuat, anti brute-force (`429`), anti-replay OTP, cookie `HttpOnly` + `COOKIE_SECURE`. |
| **A.8.6** | Manajemen Kapasitas | Implemented | Batas resource container (`cpus: 0.50`, `memory: 256M`), tuning pool SQLAlchemy (`pool_pre_ping`, `pool_recycle`, `pool_timeout`), dan Nginx rate limit (`5r/s`, `1r/s`). |
| **A.8.13** | Pencadangan Informasi | Implemented | Skrip `scripts/backup_db.sh` (`pg_dump` + `.sha256` + retensi 7 hari) dan `scripts/restore_db.sh` (verifikasi checksum sebelum restore). |
| **A.8.15** | Pencatatan (Logging) | Implemented | Tabel `security_audit_logs` + halaman **Audit Log Keamanan** (Admin) dengan filter & ekspor CSV (`GET /api/admin/audit-logs`). |
| **A.8.20** | Keamanan Jaringan | Implemented | Isolasi 3-jaringan Docker (DB internal-only), reverse proxy Nginx IP Filter (`403`), serta header pertahanan aplikasi di FastAPI. |
| **A.8.24** | Penggunaan Kriptografi | Cloud Ready | Hash password `bcrypt`, JWT `HS256`, TOTP `HMAC-SHA1`, checksum integritas file `SHA-256`; TLS/HTTPS aktif saat deploy di Azure/Cloudflare Tunnel. |
| **A.8.26** | Persyaratan Keamanan Aplikasi | Implemented | Security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `CSP`), validasi ekstensi + *magic bytes* upload. |
| **A.8.28** | Pengkodean Aman | Implemented | Parameterized SQL query (anti-SQLi), UUID nama berkas tersimpan, pemisahan secret ke `.env` (`CHANGE_ME` pada `.env.example`). |
| **A.8.32** | Manajemen Perubahan | Implemented | Kontrol versi Git/GitHub (`v1.0.0` dan tag rilis berikutnya), branch isolasi, dan `.gitignore` ketat. |

---

## 2. Risk Register (Sebelum vs Sesudah Mitigasi)

| ID | Ancaman / Risiko | Skor Awal | Mitigasi Diterapkan | Skor Sisa |
| :--- | :--- | :---: | :--- | :---: |
| **R-01** | Pengambilalihan akun via kebocoran password / tebak OTP | Tinggi (`16`) | MFA TOTP **Opsi B**, password kuat, anti brute-force 5×, anti-replay OTP | Rendah (`4`) |
| **R-02** | Admin/penyerang menyalin QR Authenticator karyawan | Tinggi (`12`) | `mfa_enrolled=False` pada pembuatan & reset; `GET /api/auth/mfa/setup?mfa_token=...` diblokir `403` setelah terdaftar | Rendah (`3`) |
| **R-03** | SQL Injection pada pencarian global | Tinggi (`16`) | Parameterized query + filter RBAC pada mode `secure` | Rendah (`2`) |
| **R-04** | Unggahan malware menyamar sebagai `.pdf` / `.csv` | Tinggi (`12`) | Allowlist ekstensi + validasi *magic bytes* + batas 10 MB + UUID + `SHA-256` | Rendah (`3`) |
| **R-05** | Serangan DDoS menghabiskan CPU/RAM & `QueuePool` hang | Tinggi (`16`) | Nginx `geo` IP Filter (`403`) + `limit_req` (`429`) + timeout + `pool_pre_ping`/`pool_recycle` | Rendah (`4`) |
| **R-06** | Kehilangan data / korupsi berkas & database | Sedang (`9`) | `backup_db.sh` + checksum `SHA-256` + `restore_db.sh` terverifikasi | Rendah (`3`) |
| **R-07** | Penyadapan sesi di Wi-Fi publik tanpa TLS | Tinggi (`12`) | `HttpOnly`, `SameSite=Lax`, `COOKIE_SECURE=true` di balik HTTPS/Azure | Rendah (`2`) |

---

## 3. Standard Operating Procedure (SOP) Penanganan Insiden

### SOP-01: HP Karyawan Hilang / Ganti Perangkat (Reset MFA)
1. Administrator masuk ke **Direktori Karyawan** → pilih karyawan terkait.
2. Klik **Reset Kunci MFA Karyawan** dan konfirmasi.
3. Sistem menghanguskan secret lama, mengubah status ke **`Menunggu Daftar HP Baru`**, dan mencatat event `MFA_RESET_BY_ADMIN` di **Audit Log**.
4. Saat karyawan login berikutnya di HP baru, sistem menampilkan QR baru **satu kali** untuk dipindai dan dikonfirmasi dengan 6 digit OTP.

### SOP-02: Lonjakan Trafik / Dugaan Serangan DDoS
1. Pastikan `SECURITY_MODE=secure` aktif dan pantau metrik container (`CPU`/`RAM`/`PIDS`).
2. Periksa log gateway (`403` dari IP eksternal, `429` dari rate limit internal).
3. Jika aplikasi sempat mengalami hang `QueuePool` setelah uji beban mode `vulnerable`, restart `sywit-web` dan verifikasi `GET /api/health` → `HTTP 200`.
4. Ekspor **Audit Log CSV** dan log Nginx sebagai barang bukti pasca-insiden.

### SOP-03: Dugaan Kebocoran Kredensial / Secret
1. Ganti segera `JWT_SECRET` di file `.env` server (otomatis membatalkan seluruh sesi token lama) dan rotasi `POSTGRES_PASSWORD`.
2. Reset password & kunci MFA akun terdampak.
3. Audit aktivitas akun di menu **Audit Log Keamanan** (filter berdasarkan email & rentang waktu).

### SOP-04: Pencadangan & Pemulihan Database
```bash
# Backup + checksum SHA-256
./scripts/backup_db.sh

# Jadwal cron harian pukul 02:00 (opsional)
0 2 * * * /path/to/Web-sywit/scripts/backup_db.sh >> /var/log/sywit_backup.log 2>&1

# Restore dengan verifikasi checksum otomatis
./scripts/restore_db.sh ./backups/sywit_db_YYYYMMDD_HHMMSS.sql
```

---

## 4. Checklist Deploy HTTPS & Azure (Produksi)
- [ ] `SECURITY_MODE=secure`
- [ ] `COOKIE_SECURE=true` (wajib HTTPS!)
- [ ] Ganti seluruh placeholder `CHANGE_ME` / `CHANGE_ME_STRONG_SECRET` pada `.env` (atau simpan di **Azure Key Vault**).
- [ ] Set `CORS_ORIGINS` khusus domain resmi (bukan `*` atau `localhost`).
- [ ] Hubungkan `DATABASE_URL` ke **Azure Database for PostgreSQL — Flexible Server** (SSL mode `require`).
- [ ] Set `STORAGE_DRIVER=azure_blob` + `AZURE_STORAGE_CONNECTION_STRING` ke **Azure Blob Storage**.
- [ ] Pasang **TLS/HTTPS** di depan portal (Cloudflare Tunnel atau Reverse Proxy Nginx + Let's Encrypt) dan batasi port VM via **Azure NSG** (hanya `443` / tunnel).
- [ ] Rotasi password akun admin awal dan hapus akun demo yang tidak diperlukan.
