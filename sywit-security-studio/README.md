# Sywit Security Workbench

Web interaktif **Living Architecture & Security Lab** bergaya **Physical Garage Workbench** untuk mempelajari dan mempresentasikan arsitektur portal **Sywit** dan **Security Lab (Nginx + Locust)**.

## Menjalankan

Dari root repositori:

```bash
cd sywit-security-studio
npm install
./start.sh
```

Buka **`http://localhost:5186/`**.

## Modul Utama
1. **01 · Peta Arsitektur:** Diorama miniatur meja kerja garasi **3D Real-Time (Three.js)** lengkap dengan 3 tema pencahayaan (**Siang**, **Lampu**, **Studio**), **Mode Presentasi**, serta **Mode Edit** tata letak (`Sywit Web` + `PostgreSQL DB` terkunci satu paket).
2. **02 · Simulasi DDoS 1–5:** Simulator interaktif Skenario 1–5, simulasi *Post-Attack Hang* (`QueuePool TimeoutError`) & pemulihan, `docker stats`, live Nginx log, serta tabel hasil pengukuran nyata.
3. **03 · Lab MFA (TOTP):** Generator **RFC 6238 HMAC-SHA1** langsung di browser (kompatibel dengan Google/Microsoft Authenticator) beserta pembedahan 4 langkah verifikasi.
4. **04 · SQLi & RBAC:** Simulasi query SQL raw vs parameterized (`GET /api/search`) dan matriks hak akses 4 departemen bisnis (`Keuangan`, `SDM`, `Operasional`, `R&D`).
5. **05 · Klinik Insiden:** Studi kasus insiden pengujian lab, referensi menu Locust UI (`:8089`), dan daftar perintah operasional siap salin.

## Memperbarui Data Arsitektur
Semua IP, subnet, port, limit container, dan fakta arsitektur tersimpan terpusat di **`src/data/architecture.ts`**.
