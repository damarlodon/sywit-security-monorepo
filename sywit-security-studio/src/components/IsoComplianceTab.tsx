import { useState } from 'react';
import {
  ShieldCheck,
  FileCheck2,
  AlertTriangle,
  ClipboardList,
  CheckCircle2,
  Cloud,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

type ControlStatus = 'all' | 'implemented' | 'cloud-ready';

interface IsoControl {
  code: string;
  title: string;
  layer: 'Web' | 'Server' | 'Tata Kelola';
  status: 'implemented' | 'cloud-ready';
  evidence: string;
}

const ISO_CONTROLS: IsoControl[] = [
  { code: 'A.5.9', title: 'Inventarisasi Aset Informasi', layer: 'Tata Kelola', status: 'implemented', evidence: 'Peta arsitektur 3D & kontrak jaringan terpusat (architecture.ts)' },
  { code: 'A.5.15', title: 'Kontrol Akses (RBAC)', layer: 'Web', status: 'implemented', evidence: 'Isolasi 4 departemen (Keuangan, SDM, Operasional, R&D) + require_admin' },
  { code: 'A.5.18', title: 'Hak Akses & Idle Timeout', layer: 'Web', status: 'implemented', evidence: 'Logout otomatis saat idle 15 menit dengan peringatan UI (App.jsx)' },
  { code: 'A.5.24', title: 'Manajemen Insiden', layer: 'Tata Kelola', status: 'implemented', evidence: 'SOP Reset MFA, DDoS QueuePool recovery & Klinik Insiden' },
  { code: 'A.8.5', title: 'Autentikasi Aman', layer: 'Web', status: 'implemented', evidence: 'MFA TOTP Opsi B (QR terkunci 403), password kuat, anti brute-force 429, anti-replay OTP, COOKIE_SECURE' },
  { code: 'A.8.6', title: 'Manajemen Kapasitas', layer: 'Server', status: 'implemented', evidence: 'Limit CPU/RAM Docker, pool_pre_ping/recycle DB, Nginx rate limit (5r/s & 1r/s)' },
  { code: 'A.8.13', title: 'Pencadangan Informasi', layer: 'Server', status: 'implemented', evidence: 'backup_db.sh (pg_dump + SHA-256 + retensi 7 hari) & restore_db.sh' },
  { code: 'A.8.15', title: 'Logging & Monitoring', layer: 'Web', status: 'implemented', evidence: 'Tabel security_audit_logs + halaman Audit Log Admin + ekspor CSV' },
  { code: 'A.8.20', title: 'Keamanan Jaringan', layer: 'Server', status: 'implemented', evidence: '3-Network Docker isolasi DB, Nginx IP Filter (403), header pertahanan' },
  { code: 'A.8.24', title: 'Penggunaan Kriptografi', layer: 'Server', status: 'cloud-ready', evidence: 'bcrypt, JWT HS256, TOTP HMAC-SHA1, SHA-256 file hash + TLS/HTTPS di Azure/Cloudflare' },
  { code: 'A.8.26', title: 'Keamanan Aplikasi', layer: 'Web', status: 'implemented', evidence: 'CSP, X-Frame-Options, nosniff, Referrer-Policy, validasi ekstensi + magic bytes' },
  { code: 'A.8.28', title: 'Pengkodean Aman', layer: 'Web', status: 'implemented', evidence: 'Parameterized SQL (anti-SQLi), nama file UUID, .env dipisah dari Git' },
  { code: 'A.8.32', title: 'Manajemen Perubahan', layer: 'Tata Kelola', status: 'implemented', evidence: 'Git/GitHub tag rilis v1.0.0 & .gitignore ketat' },
];

const RISK_ITEMS = [
  { id: 'R-01', threat: 'Pengambilalihan akun / tebak OTP', before: 16, after: 4, control: 'A.8.5' },
  { id: 'R-02', threat: 'Kebocoran QR Authenticator karyawan', before: 12, after: 3, control: 'A.8.5' },
  { id: 'R-03', threat: 'SQL Injection pencarian global', before: 16, after: 2, control: 'A.8.28' },
  { id: 'R-04', threat: 'Upload malware menyamar .pdf/.csv', before: 12, after: 3, control: 'A.8.26' },
  { id: 'R-05', threat: 'DDoS & QueuePool hang', before: 16, after: 4, control: 'A.8.6' },
  { id: 'R-06', threat: 'Kehilangan / korupsi data DB', before: 9, after: 3, control: 'A.8.13' },
];

const SOPS = [
  {
    id: 'sop-1',
    title: 'SOP-01 · HP Karyawan Hilang / Reset MFA',
    steps: [
      'Admin membuka Direktori Karyawan → pilih pengguna → klik Reset Kunci MFA.',
      'Secret lama hangus otomatis, status menjadi "Menunggu Daftar HP Baru", tercatat di Audit Log.',
      'Saat karyawan login berikutnya, QR baru tampil sekali untuk didaftarkan di perangkat baru.',
    ],
  },
  {
    id: 'sop-2',
    title: 'SOP-02 · Penanganan Lonjakan Trafik / DDoS',
    steps: [
      'Pastikan SECURITY_MODE=secure aktif dan pantau CPU/RAM container serta log 403/429 Nginx.',
      'Jika pasca uji vulnerable terjadi QueuePool hang, restart sywit-web & verifikasi /api/health.',
      'Ekspor CSV Audit Log + log Nginx untuk dokumentasi insiden.',
    ],
  },
  {
    id: 'sop-3',
    title: 'SOP-03 · Backup & Restore Database Terverifikasi',
    steps: [
      'Jalankan Web-sywit/scripts/backup_db.sh (menghasilkan file .sql & checksum .sha256).',
      'Jadwalkan harian via cron dengan retensi otomatis 7 hari.',
      'Saat pemulihan, gunakan restore_db.sh yang wajib memverifikasi hash SHA-256 terlebih dahulu.',
    ],
  },
];

export default function IsoComplianceTab() {
  const [filter, setFilter] = useState<ControlStatus>('all');
  const [openSop, setOpenSop] = useState<string>('sop-1');

  const filtered = ISO_CONTROLS.filter((c) => filter === 'all' || c.status === filter);
  const implementedCount = ISO_CONTROLS.filter((c) => c.status === 'implemented').length;
  const avgBefore = (RISK_ITEMS.reduce((s, r) => s + r.before, 0) / RISK_ITEMS.length).toFixed(1);
  const avgAfter = (RISK_ITEMS.reduce((s, r) => s + r.after, 0) / RISK_ITEMS.length).toFixed(1);

  return (
    <div className="space-y-4">
      {/* Header Summary */}
      <div className="workbench-panel reg-corners p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-sig-ok flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            ISO/IEC 27001:2022 · ANNEX A ALIGNMENT MATRIX
          </p>
          <h2 className="font-display text-xl font-bold text-ink mt-1">
            Peta Keselarasan Standar Keamanan Sywit
          </h2>
          <p className="text-xs text-ink-muted mt-1 max-w-2xl">
            Menghubungkan kontrol ISO/IEC 27001:2022 ke implementasi nyata di <code className="text-paper">Web-sywit</code>,
            <code className="text-paper"> sywit-security-lab</code>, dan kesiapan cloud Azure.
            (Catatan: selaras kontrol/aligned, bukan klaim sertifikat audit eksternal.)
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px]">
          <div className="px-3 py-2 rounded bg-recess border border-rule text-center">
            <div className="text-lg font-bold text-sig-ok">{implementedCount}/{ISO_CONTROLS.length}</div>
            <div className="text-[9px] text-ink-dim uppercase">Implemented</div>
          </div>
          <div className="px-3 py-2 rounded bg-recess border border-rule text-center">
            <div className="text-lg font-bold text-sig-warn">{avgBefore} → {avgAfter}</div>
            <div className="text-[9px] text-ink-dim uppercase">Skor Risiko</div>
          </div>
        </div>
      </div>

      {/* Main Grid: Controls Table + Risk/SOP */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 workbench-panel reg-corners overflow-hidden">
          <div className="px-4 py-2.5 border-b border-rule bg-recess/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-ink-muted uppercase tracking-wider">
              <FileCheck2 className="w-3.5 h-3.5 text-sig-ok" />
              Statement of Applicability (SoA)
            </div>
            <div className="flex items-center gap-1 font-mono text-[10px]">
              {(['all', 'implemented', 'cloud-ready'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={`px-2 py-0.5 rounded border cursor-pointer ${
                    filter === id
                      ? 'bg-paper text-[#152223] border-paper font-bold'
                      : 'bg-recess text-ink-muted border-rule hover:text-ink'
                  }`}
                >
                  {id === 'all' ? 'Semua' : id === 'implemented' ? 'Implemented' : 'Cloud Ready'}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-rule font-mono text-[10px] text-ink-dim uppercase">
                  <th className="py-2 px-3">Kode</th>
                  <th className="py-2 px-2">Kontrol</th>
                  <th className="py-2 px-2">Lapisan</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-3">Bukti Teknis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule/70">
                {filtered.map((c) => (
                  <tr key={c.code} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3 font-mono font-bold text-sig-warn whitespace-nowrap">
                      {c.code}
                    </td>
                    <td className="py-2.5 px-2 font-semibold text-ink whitespace-nowrap">
                      {c.title}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[10.5px] text-ink-muted whitespace-nowrap">
                      {c.layer}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      {c.status === 'implemented' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sig-ok/15 text-sig-ok font-mono text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> OK
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sig-info/15 text-sig-info font-mono text-[10px] font-bold">
                          <Cloud className="w-3 h-3" /> Cloud
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-ink-muted text-[11.5px]">
                      {c.evidence}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 space-y-4">
          {/* Risk Register */}
          <div className="workbench-panel reg-corners p-4 space-y-3">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-sig-warn" />
              Risk Register (Sebelum → Sesudah)
            </h3>
            <div className="space-y-2.5">
              {RISK_ITEMS.map((r) => (
                <div key={r.id} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-ink font-medium truncate pr-2">
                      <span className="font-mono text-ink-dim mr-1">{r.id}</span>
                      {r.threat}
                    </span>
                    <span className="font-mono text-[10px] shrink-0">
                      <span className="text-sig-danger">{r.before}</span>
                      <span className="text-ink-dim"> → </span>
                      <span className="text-sig-ok font-bold">{r.after}</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-recess overflow-hidden flex">
                    <div className="bg-sig-ok h-full" style={{ width: `${(r.after / 20) * 100}%` }} />
                    <div className="bg-sig-danger/35 h-full" style={{ width: `${((r.before - r.after) / 20) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SOP Accordions */}
          <div className="workbench-panel reg-corners p-4 space-y-2.5">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
              <ClipboardList className="w-3.5 h-3.5 text-sig-info" />
              Ringkasan SOP Insiden &amp; Backup
            </h3>
            {SOPS.map((sop) => {
              const open = openSop === sop.id;
              return (
                <div key={sop.id} className="border border-rule rounded bg-recess/60 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenSop(open ? '' : sop.id)}
                    className="w-full px-3 py-2 flex items-center justify-between text-left text-[11.5px] font-semibold text-ink hover:bg-white/[0.03] cursor-pointer"
                  >
                    <span>{sop.title}</span>
                    {open ? <ChevronUp className="w-3.5 h-3.5 text-ink-dim" /> : <ChevronDown className="w-3.5 h-3.5 text-ink-dim" />}
                  </button>
                  {open && (
                    <ol className="px-3 pb-2.5 pl-6 list-decimal space-y-1 text-[11px] text-ink-muted">
                      {sop.steps.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
