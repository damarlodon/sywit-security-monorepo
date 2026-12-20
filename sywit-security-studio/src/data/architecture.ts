export type SecurityMode = 'vulnerable' | 'secure';
export type StageId = 1 | 2 | 3;

export interface ArchNetwork {
  id: string;
  label: string;
  subnet: string;
  internal: boolean;
  stage: StageId;
  color: string;
  description: string;
}

export interface ArchNode {
  id: string;
  name: string;
  shortLabel: string;
  subtitle: string;
  zone: 'host' | 'edge' | 'internal' | 'external' | 'cloud' | 'vpn';
  stage: StageId;
  ip: string;
  ports: string;
  limits: string;
  role: string;
  whyExists: string;
  whenDown: string;
  keyFacts: string[];
  accent: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ScenarioSpec {
  id: 1 | 2 | 3 | 4 | 5;
  code: string;
  title: string;
  analogy: string;
  defaultMode: SecurityMode;
  profile: string;
  sourceLabel: string;
  sourceIp: string;
  expectedCode: '200' | '403' | '429' | '504';
  summary: string;
  passCriteria: string;
}

export interface IncidentCase {
  id: string;
  code: string;
  severity: 'critical' | 'high' | 'medium';
  title: string;
  symptom: string;
  rootCause: string;
  evidence: string;
  fix: string;
  prevention: string;
}

export const ARCH_META = {
  projectName: 'Sywit Security Workbench',
  systemUnderTest: 'Sywit — Portal Keuangan & Data Internal',
  revision: 'REV 2.1 — LOCKED SPEC',
  lastUpdated: '20 Des 2026',
  hostEnv: 'Ubuntu 24.04 LTS • Docker Engine + Compose v2',
  seedAdmin: {
    email: 'demo@sywit.example',
    passwordLabel: '•••••••• (Disamarkan)',
    totpSecret: 'GEZDGNBVGY3TQOJQ', // RFC 6238 public educational vector (bukan secret produksi)
  },
  departments: ['Keuangan', 'SDM', 'Operasional', 'R&D'] as const,
};

export const NETWORKS: ArchNetwork[] = [
  {
    id: 'edge_public_net',
    label: 'edge_public_net',
    subnet: '172.30.0.0/24',
    internal: false,
    stage: 2,
    color: '#4DA3E8',
    description:
      'Jalur akses dari browser host (http://localhost:80 & Locust UI :8089). Gateway NAT host terbaca konsisten di Nginx sebagai 172.30.0.1.',
  },
  {
    id: 'corp_internal_net',
    label: 'corp_internal_net',
    subnet: '172.28.0.0/24',
    internal: true,
    stage: 2,
    color: '#2CC27E',
    description:
      'Jaringan LAN internal terpercaya (terisolasi dari internet). Menampung sywit-web, sywit-db, dan simulasi 4 PC kantor terinfeksi (172.28.0.21–24).',
  },
  {
    id: 'external_attacker_net',
    label: 'external_attacker_net',
    subnet: '172.29.0.0/24',
    internal: true,
    stage: 2,
    color: '#E85656',
    description:
      'Jaringan luar tidak terpercaya (internal: true — tanpa rute internet agar mustahil menembak IP publik/Azure). Menampung 4 bot eksternal.',
  },
  {
    id: 'wg_vpn_net',
    label: 'WireGuard VPN (Tahap 3)',
    subnet: '10.8.0.0/24',
    internal: false,
    stage: 3,
    color: '#9B87F5',
    description:
      'Terowongan VPN terenkripsi (Tahap 3). Sudah disiapkan rule deny 10.8.0.0/24 pada nginx.secure.conf untuk uji isolasi ESP32-S3 / klien VPN.',
  },
];

export const ARCH_NODES: ArchNode[] = [
  // Host / User
  {
    id: 'host-browser',
    name: 'Browser Host',
    shortLabel: 'PENGGUNA ASLI',
    subtitle: 'http://localhost',
    zone: 'host',
    stage: 1,
    ip: '172.30.0.1 (NAT)',
    ports: 'Client → :80',
    limits: 'Komputer Host',
    role: 'Pengguna asli (Administrator / Karyawan) yang membuka portal Sywit dari browser.',
    whyExists: 'Mewakili pengguna sah untuk membuktikan website tetap cepat saat serangan berlangsung.',
    whenDown: 'Jika akses lewat :80 macet, berarti gateway atau sywit-web sedang terganggu.',
    keyFacts: [
      'Akses wajib lewat Nginx (:80)',
      'Akses langsung localhost:8000 DITOLAK (port tertutup)',
      'Terbaca di log Nginx sebagai IP 172.30.0.1',
    ],
    accent: '#4DA3E8',
    x: 24,
    y: 34,
    w: 192,
    h: 122,
  },
  // Stage 3 VPN Node
  {
    id: 'wireguard-vpn',
    name: 'WireGuard VPN',
    shortLabel: 'VPN / ESP32-S3',
    subtitle: 'Tahap 3 Roadmap',
    zone: 'vpn',
    stage: 3,
    ip: '10.8.0.0/24',
    ports: 'UDP 51820 (rencana)',
    limits: 'Tunnel terenkripsi',
    role: 'Akses remote terenkripsi & simulasi perangkat IoT/ESP32-S3 di jaringan VPN.',
    whyExists: 'Di nginx.secure.conf, subnet 10.8.0.0/24 sudah masuk daftar geo blocked_client_ip (HTTP 403).',
    whenDown: 'Remote admin / node IoT tidak dapat terhubung ke gateway internal.',
    keyFacts: [
      'Rule siap di nginx.secure.conf',
      'Subnet 10.8.0.0/24 → HTTP 403',
      'Rencana aktivasi pada Tahap 3',
    ],
    accent: '#9B87F5',
    x: 24,
    y: 174,
    w: 192,
    h: 120,
  },
  // Stage 3 Cloudflare Tunnel
  {
    id: 'cloudflare-tunnel',
    name: 'Cloudflare Tunnel',
    shortLabel: 'CLOUDFLARED',
    subtitle: 'Akses Publik (Tahap 3)',
    zone: 'cloud',
    stage: 3,
    ip: 'HTTPS → :80',
    ports: 'HTTPS 443 → :80',
    limits: 'Outbound-only tunnel',
    role: 'Mengekspos portal ke domain HTTPS publik tanpa membuka port router rumah/kampus.',
    whyExists: 'Menghilangkan kebutuhan port-forwarding publik dan menambahkan lapisan DDoS edge.',
    whenDown: 'Akses domain publik terputus, namun akses lokal http://localhost tetap hidup.',
    keyFacts: [
      'Menempel ke edge_public_net',
      'Terhubung ke Nginx Gateway (:80)',
      'Bot internal:true tidak bisa keluar ke sini',
    ],
    accent: '#E5A93C',
    x: 342,
    y: 24,
    w: 192,
    h: 122,
  },
  // External Attackers
  {
    id: 'ext-bots',
    name: 'External DDoS Cluster',
    shortLabel: '4 BOT LUAR',
    subtitle: 'ddos-bot-1..4-ext',
    zone: 'external',
    stage: 2,
    ip: '172.29.0.11 – .14',
    ports: 'Outbound → :80',
    limits: '0.25 CPU / 128MB per bot',
    role: '4 worker Locust terpisah di jaringan luar tidak terpercaya (external_attacker_net).',
    whyExists: 'Menyimulasikan penyerang internet untuk uji Skenario 2 (tanpa filter) & Skenario 3 (blokir 403).',
    whenDown: 'Tidak ada trafik serangan eksternal; aktif hanya dengan --profile ddos-external.',
    keyFacts: [
      'internal: true (mustahil keluar ke internet)',
      '80% POST /api/reports/generate (heavy)',
      '20% GET /api/search?q=ab',
    ],
    accent: '#E85656',
    x: 24,
    y: 332,
    w: 192,
    h: 122,
  },
  // Internal LAN Bots
  {
    id: 'int-bots',
    name: 'Internal LAN Bots',
    shortLabel: '4 PC KANTOR',
    subtitle: 'ddos-bot-1..4-int',
    zone: 'internal',
    stage: 2,
    ip: '172.28.0.21 – .24',
    ports: 'Outbound → :80',
    limits: '0.25 CPU / 128MB per bot',
    role: 'Simulasi PC kantor terinfeksi malware di dalam jaringan LAN terpercaya.',
    whyExists: 'Lolos filter IP (karena subnet 172.28.0.0/24 sah) agar langsung menguji Rate Limiter (HTTP 429).',
    whenDown: 'Aktif hanya dengan --profile ddos-internal pada Skenario 4.',
    keyFacts: [
      'Berada di corp_internal_net',
      'Lolos geo filter → masuk limit_req',
      'Target hasil: HTTP 429 Too Many Requests',
    ],
    accent: '#E5A93C',
    x: 24,
    y: 472,
    w: 192,
    h: 122,
  },
  // Locust Master
  {
    id: 'locust-master',
    name: 'Locust Master',
    shortLabel: 'KOMANDAN BOT',
    subtitle: 'Web UI :8089',
    zone: 'edge',
    stage: 2,
    ip: '.30.20 / .28.20 / .29.20',
    ports: '8089:8089 • 5557/tcp',
    limits: '0.50 CPU / 256MB RAM',
    role: 'Komandan yang membagi jumlah Virtual Users ke 4 worker dan mengumpulkan statistik RPS/Failures.',
    whyExists: 'Menyediakan grafik live, kategorisasi 403/429/504, dan ekspor bukti CSV/HTML ke ./reports/.',
    whenDown: 'Worker kehilangan koordinator dan tidak bisa memulai serangan baru.',
    keyFacts: [
      'Image kustom: locust:2.32.2 + pyotp',
      'Login & MFA TOTP otomatis dari .env',
      'Host target terkunci: security-nginx-gateway:80',
    ],
    accent: '#E5A93C',
    x: 300,
    y: 472,
    w: 204,
    h: 122,
  },
  // Nginx Gateway
  {
    id: 'nginx-gateway',
    name: 'Nginx Gateway',
    shortLabel: 'SATPAM GERBANG',
    subtitle: 'Firewall & Rate Limit',
    zone: 'edge',
    stage: 2,
    ip: '.30.10 / .28.2 / .29.2',
    ports: '80:80 (satu-satunya pintu)',
    limits: '0.50 CPU / 128MB RAM',
    role: 'Satpam gerbang (Reverse Proxy): IP filter, Rate Limit bertingkat, Connection Limit, dan timeout cepat.',
    whyExists: 'Menahan serangan SEBELUM menyentuh sywit-web sehingga backend tetap aman di CPU < 1%.',
    whenDown: 'Seluruh akses ke Sywit terputus karena port 8000 sengaja ditutup dari host.',
    keyFacts: [
      'geo + if (rewrite phase) → murni 403 sebelum 429',
      'api_limit 5r/s (burst 10) • report_limit 1r/s (burst 2)',
      'proxy_read_timeout 10s (gagal rapi 504)',
    ],
    accent: '#2CC27E',
    x: 300,
    y: 214,
    w: 204,
    h: 146,
  },
  // Sywit Web
  {
    id: 'sywit-web',
    name: 'Sywit Web Server',
    shortLabel: 'APLIKASI UTAMA',
    subtitle: 'FastAPI + React 18 SPA',
    zone: 'internal',
    stage: 1,
    ip: '172.28.0.10',
    ports: '8000/tcp (internal only)',
    limits: '0.50 CPU / 256MB RAM',
    role: 'System Under Test: Portal Keuangan & Data Internal (4 divisi: Keuangan, SDM, Operasional, R&D).',
    whyExists: 'Menyediakan target realistis uji MFA, SQL Injection, RBAC, upload allowlist, dan DDoS.',
    whenDown: 'Di Skenario 2: QueuePool TimeoutError + RAM 256MiB (100%) → HTTP 504 berkepanjangan.',
    keyFacts: [
      'SECURITY_MODE: vulnerable | secure',
      'SQLAlchemy QueuePool: 5 + overflow 10 (max 15)',
      'Endpoint berat: POST /api/reports/generate (2.000 baris)',
    ],
    accent: '#4DA3E8',
    x: 586,
    y: 214,
    w: 204,
    h: 146,
  },
  // Sywit DB
  {
    id: 'sywit-db',
    name: 'PostgreSQL 16 DB',
    shortLabel: 'BRANKAS DATA',
    subtitle: '5 Tabel • 2.000 Sales',
    zone: 'internal',
    stage: 1,
    ip: '172.28.0.5',
    ports: '5432/tcp (internal only)',
    limits: '0.50 CPU / 256MB RAM',
    role: 'Menyimpan metadata 5 tabel: users, files, notifications, activity_logs, & 2.000 baris sales_records.',
    whyExists: '100% kompatibel dengan Azure Database for PostgreSQL – Flexible Server.',
    whenDown: 'Login, pencarian, upload metadata, dan agregasi laporan semuanya berhenti.',
    keyFacts: [
      'File biner PDF/Foto TIDAK disimpan di DB',
      'Volume persisten: sywit_lab_pgdata',
      'Healthcheck pg_isready setiap 5 detik',
    ],
    accent: '#2CC27E',
    x: 586,
    y: 416,
    w: 204,
    h: 136,
  },
  // Stage 3 Azure Cloud
  {
    id: 'azure-cloud',
    name: 'Azure Cloud',
    shortLabel: 'CLOUD DATACENTER',
    subtitle: 'Blob Storage + PG Flex',
    zone: 'cloud',
    stage: 3,
    ip: 'HTTPS (Tahap 3)',
    ports: '443 / 5432 TLS',
    limits: 'Cloud Managed Service',
    role: 'Layer infrastruktur/IT (dipisah dari portal bisnis): penyimpanan file biner & database terkelola.',
    whyExists: 'STORAGE_DRIVER=azure_blob memungkinkan kode yang sama langsung pindah dari lokal ke Azure.',
    whenDown: 'Portal lokal tetap jalan dengan mode STORAGE_DRIVER=local + ./uploads/.',
    keyFacts: [
      'Azure Blob Storage (PDF, Foto, XLSX)',
      'Azure Database for PostgreSQL Flexible Server',
      'Menjadi alasan divisi IT/Eng dipisah ke layer server',
    ],
    accent: '#4DA3E8',
    x: 866,
    y: 222,
    w: 186,
    h: 146,
  },
];

export const SCENARIOS: ScenarioSpec[] = [
  {
    id: 1,
    code: 'SCN-01',
    title: 'Akses Normal & NAT Check',
    analogy: 'Cek pintu depan terbuka & pintu belakang terkunci',
    defaultMode: 'secure',
    profile: 'Tanpa bot (core stack saja)',
    sourceLabel: 'Browser Host',
    sourceIp: '172.30.0.1',
    expectedCode: '200',
    summary:
      'Memastikan pengguna sah dari host masuk lewat Nginx (:80) dengan status 200 OK dan akses langsung ke port 8000 tertutup.',
    passCriteria: 'http://localhost → 200 OK (~12ms), log Nginx mencatat 172.30.0.1, localhost:8000 → REFUSED.',
  },
  {
    id: 2,
    code: 'SCN-02',
    title: 'External DDoS — Mode Rentan',
    analogy: 'Penyerbuan massal tanpa satpam gerbang',
    defaultMode: 'vulnerable',
    profile: '--profile ddos-external',
    sourceLabel: '4 Bot External',
    sourceIp: '172.29.0.11–14',
    expectedCode: '504',
    summary:
      'Baseline Red Team: tanpa IP filter dan rate limit, 100–150 user virtual langsung membanjiri POST /api/reports/generate hingga RAM 100% dan QueuePool penuh.',
    passCriteria:
      'RAM sywit-web 256MiB/256MiB (100%), BLOCK I/O thrashing, muncul 504 Gateway Timeout & post-attack hang.',
  },
  {
    id: 3,
    code: 'SCN-03',
    title: 'External DDoS — Mode Aman',
    analogy: 'Satpam mengusir orang asing langsung di pagar',
    defaultMode: 'secure',
    profile: '--profile ddos-external',
    sourceLabel: '4 Bot External',
    sourceIp: '172.29.0.11–14',
    expectedCode: '403',
    summary:
      'Blue Team: aturan geo $blocked_client_ip di Nginx memblokir 172.29.0.0/24 pada fase rewrite — sebelum masuk rate limiter maupun sywit-web.',
    passCriteria: '100% request bot → 403 Forbidden (627.9 RPS), sywit-web CPU ~0.13%, browser tetap 200 OK (~16ms).',
  },
  {
    id: 4,
    code: 'SCN-04',
    title: 'Internal LAN DDoS — Mode Aman',
    analogy: 'PC kantor terinfeksi — lolos pagar, ditahan antrean',
    defaultMode: 'secure',
    profile: '--profile ddos-internal',
    sourceLabel: '4 Bot Internal',
    sourceIp: '172.28.0.21–24',
    expectedCode: '429',
    summary:
      'Bot dari LAN terpercaya (172.28.0.0/24) lolos filter IP, tetapi langsung tertahan limit_req (api 5r/s, report 1r/s) dan limit_conn (10/IP).',
    passCriteria:
      'Hasil uji nyata: 11.291 req (357.8 RPS), ~97.6% → 429 Too Many Requests (median 1 ms), RAM 79.86 MiB (31.2%), pulih 200 OK dalam 6.8 ms.',
  },
  {
    id: 5,
    code: 'SCN-05',
    title: 'Bukti Laporan & Teardown',
    analogy: 'Arsip hasil eksperimen & bereskan meja kerja',
    defaultMode: 'secure',
    profile: 'Download Data + teardown.sh',
    sourceLabel: 'Locust Master',
    sourceIp: '172.30.0.20',
    expectedCode: '200',
    summary:
      'Ekspor laporan CSV & HTML dari tab Download Data Locust ke ./reports/, lalu hentikan seluruh profil bot dan container secara bersih.',
    passCriteria: 'File CSV/HTML tersimpan rapi di reports/ dan docker ps bersih setelah ./scripts/teardown.sh.',
  },
];

export const OBSERVED_BENCHMARKS = [
  { metric: 'RAM sywit-web', vuln: '256 MiB / 256 MiB (100%)', secure: '70.1 MiB / 256 MiB (27.4%)' },
  { metric: 'CPU sywit-web', vuln: 'Thrashing (Block I/O 2.36 GB)', secure: '0.13% (hampir nol)' },
  { metric: 'Thread / PIDS', vuln: '46 threads (hang)', secure: '6 threads (normal)' },
  { metric: 'Trafik Diterima Gateway', vuln: 'Diteruskan penuh ke backend', secure: '65.7 MB disaring Nginx' },
  { metric: 'Trafik Tembus ke sywit-web', vuln: '20.1 MB (tumbang)', secure: '59 kB (terlindungi)' },
  { metric: 'Status Bot (172.29.0.11–14)', vuln: '504 Gateway Timeout', secure: '100% 403 Forbidden (627.9 RPS)' },
  { metric: 'Akses Browser (172.30.0.1)', vuln: 'Hang / 504 setelah stop', secure: '200 OK dalam 16 ms' },
  { metric: 'Skenario 4 (Internal 172.28.0.21–24)', vuln: 'Tanpa limit → 504', secure: '11.022× 429 (97.6%), median 1 ms, pulih 6.8 ms' },
];

export const INCIDENT_CASES: IncidentCase[] = [
  {
    id: 'inc-queuepool',
    code: 'INC-01',
    severity: 'critical',
    title: 'Masih 504 Gateway Timeout Setelah Locust Di-STOP',
    symptom: 'Serangan sudah dihentikan dan stats di-reset, tetapi http://localhost tetap gagal dimuat (HTTP 000 / 504).',
    rootCause:
      'Post-attack downtime akibat exhaustion: 46 thread lama di FastAPI masih mengantre berebut 15 slot koneksi PostgreSQL (pool_size=5 + max_overflow=10) dengan timeout 30 detik.',
    evidence:
      'sqlalchemy.exc.TimeoutError: QueuePool limit of size 5 overflow 10 reached, connection timed out, timeout 30.00 | PIDS: 46 (normal: 6)',
    fix: 'Jalankan ./scripts/switch_mode.sh secure (blokir sumber serangan + recreate sywit-web) atau docker restart sywit-web.',
    prevention: 'Pasang Nginx rate limiting + IP filtering di depan upstream serta batasi koneksi & timeout lebih ketat.',
  },
  {
    id: 'inc-nginx-phase',
    code: 'INC-02',
    severity: 'high',
    title: 'Bot Eksternal Terkena 429 Duluan Sebelum 403',
    symptom: 'Pada Skenario 3 awal, log Nginx menunjukkan 10.201 baris 429 dan hanya 483 baris 403 untuk IP 172.29.0.11–14.',
    rootCause:
      'Urutan fase pemrosesan Nginx: directive limit_req (PREACCESS phase) berjalan LEBIH DULU dibanding allow/deny (ACCESS phase).',
    evidence:
      '483 "403" vs 10201 "429" saat menggunakan deny 172.29.0.0/24; berubah menjadi 100% murni 403 setelah memakai geo + if return 403.',
    fix: 'Gunakan blok geo $blocked_client_ip + if ($blocked_client_ip) { return 403; } pada fase rewrite.',
    prevention: 'Selalu pahami phase order Nginx (rewrite → access → preaccess → content) saat menggabungkan ACL & rate limit.',
  },
  {
    id: 'inc-port8000',
    code: 'INC-03',
    severity: 'high',
    title: 'Kenapa Port 8000 Harus Ditutup dari Host?',
    symptom: 'Akses http://localhost:8000 menghasilkan Connection refused.',
    rootCause: 'Sengaja ditutup agar tidak ada penyerang maupun pengguna yang bisa melewati Nginx Security Gateway (bypass WAF/rate limit).',
    evidence: 'docker-compose.lab.yml tidak memiliki bagian ports: pada sywit-web; hanya security-nginx-gateway yang membuka 80:80.',
    fix: 'Akses portal Sywit selalu lewat http://localhost (port 80).',
    prevention: 'Prinsip Single Entry Point / Defense-in-Depth: backend hanya berada di internal Docker network.',
  },
  {
    id: 'inc-it-separation',
    code: 'INC-04',
    severity: 'medium',
    title: 'Kenapa Departemen IT/Engineering Dipisah ke Layer Server?',
    symptom: 'Folder IT & Engineering di portal bisnis terasa membingungkan karena mencampur dokumen bisnis dengan infrastruktur.',
    rootCause: 'Portal Sywit melayani bisnis (Keuangan, SDM, Operasional, R&D), sementara server, Nginx, Azure Blob, & SIEM dikelola di layer infrastruktur.',
    evidence: 'User seed disesuaikan ke 4 divisi bisnis saja; IT/DevOps direpresentasikan pada layer Azure Cloud & Nginx Gateway.',
    fix: 'Pisahkan domain aplikasi bisnis vs domain keamanan/infrastruktur (separation of concerns).',
    prevention: 'Gunakan RBAC bisnis untuk data perusahaan, dan kontrol akses server/cloud terpisah untuk tim infrastruktur.',
  },
];

export const LOCUST_GLOSSARY = [
  { term: 'USERS', desc: 'Jumlah penyerang virtual aktif (dibagi rata ke 4 worker bot).' },
  { term: 'RPS', desc: 'Requests Per Second — total tembakan per detik (Skenario 3 mencapai 627.9 RPS).' },
  { term: 'STOP', desc: 'Menghentikan semua request bot secara instan.' },
  { term: 'RESET / Edit', desc: 'Mengosongkan angka statistik lama atau mengubah jumlah user & ramp up.' },
  { term: 'Statistics', desc: 'Tabel jumlah request, # Fails, Median, Average, dan 95%ile waktu respons (ms).' },
  { term: 'Charts', desc: 'Grafik real-time RPS, Response Time, dan jumlah Users (terbaik untuk laporan).' },
  { term: 'Failures', desc: 'Alasan kegagalan (Mitigated 403 / 429 vs Target Overloaded 502/504).' },
  { term: 'Exceptions', desc: 'Error internal pada script Python bot (idealnya 0).' },
  { term: 'Current Ratio', desc: 'Bukti komposisi serangan (~80% reports/generate, ~20% search).' },
  { term: 'Download Data', desc: 'Ekspor bukti CSV & HTML untuk Skenario 5 ke folder reports/.' },
  { term: 'Workers', desc: 'Daftar 4 container bot yang terhubung (ddos-bot-1..4).' },
];

export const RBAC_MATRIX = [
  { feature: 'Lihat KPI Dashboard', admin: '4 KPI penuh (lintas divisi)', staff: '2 KPI ringkas (divisi sendiri)' },
  { feature: 'Filter Departemen Topbar', admin: 'Semua / Keuangan / SDM / Ops / R&D', staff: 'Terkunci ke divisi sendiri' },
  { feature: 'Buat Akun Karyawan Baru', admin: 'Diizinkan (+ auto TOTP secret)', staff: 'Ditolak (HTTP 403 Forbidden)' },
  { feature: 'Akses Berkas "Terbatas (Manajemen)"', admin: 'Bisa melihat semua', staff: 'Tersembunyi & ditolak API' },
  { feature: 'Akses Berkas "Hanya Departemen"', admin: 'Bisa melihat semua divisi', staff: 'Hanya divisi sendiri' },
  { feature: 'Akses Berkas "Semua Karyawan"', admin: 'Bisa melihat', staff: 'Bisa melihat (kolaborasi umum)' },
  { feature: 'Hapus Berkas', admin: 'Semua berkas', staff: 'Hanya berkas unggahan sendiri' },
  { feature: 'Reset MFA User Lain', admin: 'Diizinkan', staff: 'Hanya MFA pribadi' },
];

export const SAMPLE_SQL_FILES = [
  { id: 1, name: 'Laporan_Penjualan_Desember_2026.csv', dept: 'Keuangan', access: 'semua_karyawan' },
  { id: 2, name: 'Pedoman_Kerja_Internal_2026.pdf', dept: 'SDM', access: 'semua_karyawan' },
  { id: 3, name: 'Laporan_Audit_Internal_2026.pdf', dept: 'Keuangan', access: 'terbatas_manajemen' },
  { id: 4, name: 'Foto_Kunjungan_Klien_Bandung.png', dept: 'Operasional', access: 'hanya_departemen' },
];

export const SAMPLE_SQL_USERS = [
  { id: 1, name: 'Damar N.', email: 'admin@sywit.example', dept: 'Keuangan', role: 'administrator' },
  { id: 2, name: 'Budi Santoso', email: 'budi@sywit.example', dept: 'R&D', role: 'karyawan' },
  { id: 3, name: 'Siti Rahma', email: 'siti@sywit.example', dept: 'Keuangan', role: 'karyawan' },
  { id: 4, name: 'Andi Pratama', email: 'andi@sywit.example', dept: 'Operasional', role: 'karyawan' },
  { id: 5, name: 'Dewi Lestari', email: 'dewi@sywit.example', dept: 'SDM', role: 'karyawan' },
];
