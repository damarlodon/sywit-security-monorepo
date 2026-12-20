# Product Requirements Document (PRD)

## Sywit — Portal Keuangan & Data Internal Perusahaan

---

## 1. Ringkasan Produk & Identitas

* **Nama Aplikasi:** Sywit (*Sync Duit*)
* **Headline (Sidebar):** `Portal Keuangan & Data Internal`
* **Tagline (Halaman Login):** *"Sinkronisasi laporan finansial, berkas kerja, dan kolaborasi tim dalam satu pintu."*
* **Tujuan Proyek:** Aplikasi web internal perusahaan dengan rasio **30% Fungsional** (sebagai *System Under Test* untuk pengujian Keamanan Sistem Informasi: MFA, SQL Injection, DDoS, RBAC) dan **70% Dummy Statis** (untuk tampilan korporat yang realistis).
* **Fokus Pengembangan Tahap 1:** Tampilan dan alur kerja **Administrator**, dengan struktur database dan otorisasi yang sudah siap mendukung peran **Karyawan (Staff)**.
* **Mode Keamanan (`SECURITY_MODE`):** Dikendalikan melalui *environment variable* (`vulnerable` untuk simulasi Red Team, `secure` untuk pembuktian mitigasi Blue Team).

---

## 2. Analisis & Pembersihan Redundansi UI/UX

Berdasarkan evaluasi desain dashboard sebelumnya, berikut penyederhanaan agar tidak ada fitur atau tombol yang ganda:

| Elemen Sebelumnya | Masalah Redundansi | Keputusan Desain Final (Bersih) |
| --- | --- | --- |
| **Avatar Kanan Atas** vs **Kartu Profil Kiri Bawah** | Profil pengguna muncul di dua tempat sekaligus. | **Hapus Avatar di pojok kanan atas.** Informasi akun & tombol *Log Out* cukup berada di pojok kiri bawah sidebar. |
| **Tombol `+ Upload File` (Topbar)** vs **Widget `Kirim & Bagikan Berkas` (Dashboard)** vs **Menu `Berbagi File` (Sidebar)** | Tiga tempat berbeda melakukan hal yang terasa sama. | **Hapus tombol `+ Upload File` di Topbar.** Bedakan fungsi dua sisanya secara tegas:<br>1. **Widget Dashboard (`Unggah Cepat`):** Khusus untuk *drag-and-drop* cepat 1 file langsung dari beranda.<br>2. **Menu Sidebar (`Manajemen Berkas`):** Halaman repositori penuh untuk menjelajahi folder departemen, filter, *preview* PDF/Foto, unduh, dan hapus file. |
| **Header Topbar Final** | Terlalu penuh ikon. | Hanya berisi 3 elemen bersih: **Global Search Bar**, **Dropdown Filter Departemen**, dan **Ikon Lonceng Notifikasi (Fungsional)**. |

---

## 3. Arsitektur Database & Penyimpanan File (Azure-Ready)

### A. Rekomendasi Database: **PostgreSQL 16**

* **Alasan:** PostgreSQL adalah standar industri yang 100% kompatibel dengan layanan **Azure Database for PostgreSQL – Flexible Server**, mendukung pencarian teks (`ILIKE`) untuk fitur *Global Search*, serta sangat ringan dijalankan di Docker lokal (`postgres:16-alpine`).
* **Aturan Penyimpanan File (PDF & Foto):** File biner (`.pdf`, `.jpg`, `.png`, `.xlsx`, `.docx`) **tidak boleh disimpan langsung di dalam database** karena akan membebani RAM dan memperlambat query. Database hanya menyimpan **metadata** (nama file, path/URL, ukuran, departemen, pengunggah).

### B. Strategi Penyimpanan File (Hybrid Storage Driver)

Gunakan pola `STORAGE_DRIVER` di *environment variable* agar kode yang sama bisa berjalan di lokal maupun Azure:

* `STORAGE_DRIVER=local` → Menyimpan file PDF & foto ke volume Docker lokal (`./uploads/`).
* `STORAGE_DRIVER=azure_blob` → Menyimpan file PDF & foto ke **Azure Blob Storage** (menggunakan library `azure-storage-blob`).

### C. Skema Tabel PostgreSQL

1. **`users`** (Autentikasi, Role, & MFA)

   * `id` (UUID / SERIAL PK)
   * `full_name` (VARCHAR)
   * `email` (VARCHAR UNIQUE)
   * `password_hash` (VARCHAR — bcrypt)
   * `department` (VARCHAR: Keuangan, SDM, Operasional, R&D, IT)
   * `role` (ENUM: `'administrator'`, `'karyawan'`)
   * `totp_secret` (VARCHAR — base32 untuk `pyotp`)
   * `is_mfa_enabled` (BOOLEAN DEFAULT TRUE)
   * `is_online` (BOOLEAN DEFAULT FALSE)
   * `created_at` (TIMESTAMP)

2. **`files`** (Metadata Berkas PDF, Foto, Excel, Dokumen)

   * `id` (SERIAL PK)
   * `original_name` (VARCHAR)
   * `stored_path` (VARCHAR — path lokal atau URL Azure Blob)
   * `mime_type` (VARCHAR — e.g., `application/pdf`, `image/png`)
   * `file_size_kb` (INTEGER)
   * `department` (VARCHAR)
   * `access_level` (ENUM: `'semua_karyawan'`, `'hanya_departemen'`, `'terbatas_manajemen'`)
   * `status` (VARCHAR: `'Selesai'`, `'Terverifikasi'`)
   * `uploaded_by` (FK → `users.id`)
   * `created_at` (TIMESTAMP)

3. **`notifications`** (Notifikasi Fungsional)

   * `id` (SERIAL PK)
   * `user_id` (FK → `users.id`, nullable untuk broadcast semua admin)
   * `title` (VARCHAR)
   * `message` (TEXT)
   * `type` (ENUM: `'file_upload'`, `'account_created'`, `'report_ready'`, `'security'`)
   * `is_read` (BOOLEAN DEFAULT FALSE)
   * `created_at` (TIMESTAMP)

4. **`activity_logs`** (Log Aktivitas Kolaborasi Live)

   * `id` (SERIAL PK)
   * `user_id` (FK → `users.id`)
   * `action_text` (TEXT — misal: *"mengunggah Laporan_Finansial_Q4.xlsx ke folder Keuangan"*)
   * `created_at` (TIMESTAMP)

5. **`sales_records`** (Data Penjualan untuk Grafik & Target Beban DDoS)

   * `id` (SERIAL PK)
   * `month` (VARCHAR)
   * `department` (VARCHAR)
   * `revenue_idr` (BIGINT)
   * `target_idr` (BIGINT)
   * *(Seed minimal 2.000 baris sintetis agar endpoint generator laporan memproses agregasi nyata)*

---

## 4. Pemisahan Hak Akses (Administrator vs. Karyawan)

| Fitur / Area | Administrator (Fokus Tahap 1) | Karyawan (Staff) |
| --- | --- | --- |
| **KPI Dashboard Atas** | Melihat 4 KPI penuh: Total Penjualan Bulanan, File Dibagikan, Penyimpanan Tim, & Karyawan Online. | Hanya melihat KPI ringkas: Total Berkas Departemen & Tugas/Aktivitas Pribadi. |
| **Pembuatan Akun Baru** | **Bisa** membuat akun karyawan baru + mengatur departemen & role. | **Tidak bisa** (menu disembunyikan, API mengembalikan `403 Forbidden`). |
| **Ganti Password & MFA** | **Bisa** ganti password sendiri & reset MFA user lain. | **Bisa** ganti password sendiri & kelola MFA pribadi. |
| **Akses Berkas** | Melihat semua departemen & akses `Terbatas (Manajemen)`. | Hanya melihat berkas `Semua Karyawan` dan `Hanya Departemen` miliknya. |
| **Hapus Berkas** | Bisa menghapus berkas apa pun. | Hanya bisa menghapus berkas yang diunggahnya sendiri. |

---

## 5. Spesifikasi Detail Fitur & Halaman

### A. Halaman Login & Verifikasi MFA (Fungsional)

* **Alur Login:**
  1. User memasukkan `email` dan `password` pada `POST /api/auth/login`.
  2. Jika `SECURITY_MODE=vulnerable`: Langsung lolos ke Dashboard tanpa verifikasi MFA.
  3. Jika `SECURITY_MODE=secure`: Sistem mengembalikan `mfa_required: true` dan menampilkan form input **6-digit TOTP**.
  4. User memindai QR Code (saat setup pertama via `GET /api/auth/mfa/setup`) di Google/Microsoft Authenticator lalu memasukkan kode 6 digit ke `POST /api/auth/mfa/verify` (`pyotp`).
  5. Setelah valid, server mengatur status `is_online = TRUE` dan menerbitkan HTTP-only JWT Cookie.
* **Logout (`POST /api/auth/logout`):** Menghapus cookie sesi dan mengubah `is_online = FALSE`.

### B. Global Search Bar (Fungsional — Target Uji SQL Injection)

* **Lokasi:** Topbar bagian kiri.
* **Fungsi:** Mencari secara bersamaan berdasarkan kata kunci pada **Nama Berkas (`files`)**, **Nama/Email/Departemen Karyawan (`users`)**, dan **Laporan**.
* **Endpoint:** `GET /api/search?q={keyword}&department={dept}`
* **Perilaku Keamanan:**
  * `SECURITY_MODE=vulnerable`: Menggunakan interpolasi string SQL mentah (`f"... LIKE '%{q}%'"`) sehingga rentan terhadap payload seperti `' OR '1'='1` atau `UNION SELECT`.
  * `SECURITY_MODE=secure`: Menggunakan *Parameterized Query* (`%s` di `psycopg2` / SQLAlchemy bind params) sehingga kebal SQL Injection.

### C. Sistem Notifikasi Lonceng (Fungsional)

* **Lokasi:** Pojok kanan atas Topbar (ikon lonceng dengan badge angka *unread*).
* **Pemicu Otomatis:** Notifikasi otomatis tercipta di tabel `notifications` ketika:
  1. Ada berkas baru diunggah (memberi tahu user di departemen terkait/admin).
  2. Admin membuat akun karyawan baru.
  3. Laporan penjualan berat selesai di-generate.
* **Interaksi:** Klik lonceng membuka dropdown daftar notifikasi terbaru; klik item atau tombol *"Tandai semua dibaca"* memanggil `PATCH /api/notifications/read`.

### D. Menu Sidebar 1: Dashboard (Hybrid)

* **Baris 1 (4 Kartu KPI — Khusus Admin):**
  1. Total Penjualan Bulanan (`Rp 428.500.000`, dummy/agregasi).
  2. File Dibagikan (dinamis dari `COUNT(files)`).
  3. Penyimpanan Tim (progress bar kapasitas terpakai).
  4. Karyawan Online (dinamis dari `COUNT(users WHERE is_online=TRUE)`).
* **Baris 2 (2 Kolom):**
  * *Kiri (Ruang Penyimpanan & Berbagi Data):* Tab filter departemen (`Semua File`, `Keuangan`, `SDM`, `Operasional`, `R&D`), 4 kartu folder ringkas, dan tabel 5 berkas terbaru yang diunggah (dengan tombol unduh langsung).
  * *Kanan (Unggah Cepat — Fungsional):* Area *drag-and-drop* (PDF, Foto JPG/PNG, XLSX, DOCX), dropdown Departemen Penerima, radio button Akses Berkas, dan tombol **Bagikan Berkas ke Workspace**.
* **Baris 3 (2 Kolom):**
  * *Kiri (Aktivitas Kolaborasi & Data Live):* Feed real-time dari tabel `activity_logs`.
  * *Kanan (Direktori & Kontak Cepat):* Daftar singkat karyawan beserta indikator titik hijau (*Online*) / abu-abu (*Offline*) dan kotak pencarian cepat.

### E. Menu Sidebar 2: Manajemen Berkas / Berbagi File (Fungsional)

* Halaman repositori penuh untuk seluruh dokumen di tabel `files`.
* Fitur: Filter berdasarkan Departemen & Tipe File (PDF / Foto / Dokumen), *Preview Modal* langsung di browser untuk file **Foto (JPG/PNG)** dan **PDF**, tombol Unduh (`GET /api/files/{id}/download`), dan tombol Hapus (`DELETE /api/files/{id}`).
* Validasi upload saat `SECURITY_MODE=secure`: Batasi ukuran maksimal 10MB, *allowlist* ekstensi (`.pdf`, `.jpg`, `.jpeg`, `.png`, `.xlsx`, `.docx`, `.csv`), dan acak nama file di storage dengan UUID.

### F. Menu Sidebar 3: Direktori Karyawan (Fungsional)

* Menampilkan tabel lengkap seluruh karyawan dari tabel `users`.
* **Khusus Administrator:** Tersedia tombol **`+ Tambah Akun Karyawan`** (membuka modal input Nama, Email, Password Awal, Departemen, Role → `POST /api/admin/users`). Akun baru otomatis dibuatkan `totp_secret` agar bisa langsung login dengan MFA.

### G. Menu Sidebar 4: Laporan Penjualan (Hybrid — Target Uji DDoS)

* Menampilkan grafik tren penjualan bulanan & perbandingan kuartalan (Chart.js — dummy visual).
* **Tombol `Generate Laporan Lengkap` (`POST /api/reports/generate`):** Endpoint yang sengaja dibuat berat di CPU & memori (agregasi 2.000+ baris `sales_records` + kalkulasi komputasi intensif) sebagai target utama pengujian beban bot DDoS.

### H. Menu Sidebar 5: Kolaborasi Tim (70% Dummy Statis)

* Tampilan kanal diskusi antar departemen (`#keuangan`, `#operasional`, `#sdm`, `#umum`) dan daftar tugas harian sederhana untuk melengkapi nuansa portal kerja perusahaan.

### I. Menu Sidebar 6: Pengaturan Akun (Fungsional)

* **Ganti Password Mandiri (`PUT /api/account/password`):** User (baik Admin maupun Karyawan) memasukkan password lama dan password baru.
* **Keamanan MFA:** Menampilkan status MFA aktif dan tombol lihat/reset QR Code Authenticator pribadi.

---

## 6. Spesifikasi Tech Stack & Deployment Docker

* **Backend:** Python 3.11 + FastAPI + Uvicorn + SQLAlchemy / `psycopg2-binary` + `pyotp` + `qrcode[pil]` + `passlib[bcrypt]`.
* **Frontend:** React 18 + Vite + Tailwind CSS + Lucide Icons + Chart.js.
* **Database:** PostgreSQL 16 (`postgres:16-alpine`).
* **Resource Limit Docker (untuk Lab Lokal Ubuntu):**
  * Container `sywit-web`: `cpus: '0.50'`, `memory: '256M'` (agar dampak serangan DDoS cepat terlihat tanpa membebani laptop host).
* **Seed Data Awal (Otomatis saat Startup):**
  * 1 Akun Administrator: `damar@sywit.id` / `AdminSywit2026!` (TOTP Secret: `JBSWY3DPEHPK3PXP`).
  * 4 Akun Karyawan Dummy: Budi Santoso (Engineering), Siti Rahma (Keuangan), Andi Pratama (IT), Dewi Lestari (SDM).
  * 4 Berkas Dummy awal + 2.000 baris `sales_records`.