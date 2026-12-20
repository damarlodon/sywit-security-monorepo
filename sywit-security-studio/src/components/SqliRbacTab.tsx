import { useMemo, useState } from 'react';
import {
  Search,
  ShieldAlert,
  ShieldCheck,
  Database,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  RBAC_MATRIX,
  SAMPLE_SQL_FILES,
  SAMPLE_SQL_USERS,
  type SecurityMode,
} from '../data/architecture';

interface SqliRbacTabProps {
  securityMode: SecurityMode;
  onChangeMode: (mode: SecurityMode) => void;
}

const PRESET_QUERIES = [
  { label: 'Normal: "Laporan"', value: 'Laporan' },
  { label: "SQLi Tautology: ' OR '1'='1", value: "' OR '1'='1" },
  { label: "SQLi Comment: ' OR 1=1 --", value: "' OR 1=1 --" },
];

type RoleKey = 'administrator' | 'Keuangan' | 'Operasional' | 'SDM' | 'R&D';

export default function SqliRbacTab({
  securityMode,
  onChangeMode,
}: SqliRbacTabProps) {
  const [query, setQuery] = useState("' OR '1'='1");
  const [activeRole, setActiveRole] = useState<RoleKey>('Keuangan');

  const isInjectionPayload = /('|--|;\s*|union\s+select|\bor\b\s+1\s*=\s*1|\bor\b\s+'1'='1')/i.test(
    query
  );

  const matchedFiles = useMemo(() => {
    if (securityMode === 'vulnerable' && isInjectionPayload) return SAMPLE_SQL_FILES;
    const kw = query.trim().toLowerCase();
    return SAMPLE_SQL_FILES.filter((f) => f.name.toLowerCase().includes(kw));
  }, [query, securityMode, isInjectionPayload]);

  const matchedUsers = useMemo(() => {
    if (securityMode === 'vulnerable' && isInjectionPayload) return SAMPLE_SQL_USERS;
    const kw = query.trim().toLowerCase();
    return SAMPLE_SQL_USERS.filter(
      (u) =>
        u.name.toLowerCase().includes(kw) ||
        u.email.toLowerCase().includes(kw) ||
        u.dept.toLowerCase().includes(kw)
    );
  }, [query, securityMode, isInjectionPayload]);

  const canRoleSeeFile = (role: RoleKey, file: (typeof SAMPLE_SQL_FILES)[number]) => {
    if (role === 'administrator') return true;
    if (file.access === 'semua_karyawan') return true;
    if (file.access === 'hanya_departemen' && file.dept === role) return true;
    return false;
  };

  return (
    <div className="space-y-5">
      {/* SQL Injection Interactive Simulator */}
      <div className="workbench-panel reg-corners p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-widest text-sig-warn">
              GET /api/search?q=...
            </p>
            <h2 className="font-display text-lg font-bold text-ink">
              Simulator SQL Injection (Raw Interpolation vs. Parameterized Query)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onChangeMode(securityMode === 'secure' ? 'vulnerable' : 'secure')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border font-mono text-xs font-bold cursor-pointer ${
              securityMode === 'secure'
                ? 'bg-sig-ok/20 text-sig-ok border-sig-ok/50'
                : 'bg-sig-danger/20 text-sig-danger border-sig-danger/50'
            }`}
          >
            {securityMode === 'secure' ? (
              <ShieldCheck className="w-3.5 h-3.5" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5" />
            )}
            MODE: {securityMode.toUpperCase()}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-ink-dim absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ketik kata kunci atau payload SQLi..."
              className="w-full pl-9 pr-3 py-2 rounded bg-recess border border-rule font-mono text-xs text-ink focus:outline-none focus:border-sig-info"
            />
          </div>
          {PRESET_QUERIES.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setQuery(p.value)}
              className="px-2.5 py-2 rounded bg-board-elevated border border-rule text-[11px] font-mono text-ink-muted hover:text-ink cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Generated SQL Preview */}
        <div className="p-3.5 rounded bg-recess border border-rule font-mono text-[11.5px] space-y-1.5 overflow-x-auto">
          <p className="text-[10px] uppercase tracking-wider text-ink-dim flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-sig-info" />
            Query SQL yang Dieksekusi PostgreSQL:
          </p>
          {securityMode === 'vulnerable' ? (
            <code className="block text-sig-danger whitespace-pre-wrap break-all">
              {`SELECT id, original_name, department FROM files WHERE original_name ILIKE '%${query}%' LIMIT 30;`}
            </code>
          ) : (
            <code className="block text-sig-ok whitespace-pre-wrap break-all">
              {`SELECT id, original_name, department FROM files WHERE original_name ILIKE :q LIMIT 30;   -- params = { q: "%${query}%" }`}
            </code>
          )}
        </div>

        {/* Result Preview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 rounded bg-recess/70 border border-rule space-y-2">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-ink-dim">TABEL files ({matchedFiles.length} temuan)</span>
              {securityMode === 'vulnerable' && isInjectionPayload && (
                <span className="text-sig-danger font-bold">DATA BOCOR!</span>
              )}
              {securityMode === 'secure' && isInjectionPayload && (
                <span className="text-sig-ok font-bold">TERLINDUNGI</span>
              )}
            </div>
            {matchedFiles.length === 0 ? (
              <p className="text-xs text-ink-dim italic">0 berkas cocok (payload diperlakukan sebagai teks biasa).</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {matchedFiles.map((f) => (
                  <li key={f.id} className="flex justify-between gap-2 text-ink-muted">
                    <span className="truncate font-mono text-ink">{f.name}</span>
                    <span className="text-[10.5px] shrink-0 text-sig-warn">{f.dept}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-3.5 rounded bg-recess/70 border border-rule space-y-2">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-ink-dim">TABEL users ({matchedUsers.length} temuan)</span>
              {securityMode === 'vulnerable' && isInjectionPayload && (
                <span className="text-sig-danger font-bold">SEMUA AKUN BOCOR!</span>
              )}
            </div>
            {matchedUsers.length === 0 ? (
              <p className="text-xs text-ink-dim italic">0 akun cocok.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {matchedUsers.map((u) => (
                  <li key={u.id} className="flex justify-between gap-2 text-ink-muted">
                    <span className="font-mono text-ink truncate">{u.email}</span>
                    <span className="text-[10.5px] shrink-0 text-sig-info">{u.dept}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* RBAC Simulator */}
      <div className="workbench-panel reg-corners p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-widest text-sig-info">
              Role-Based Access Control (4 Divisi Bisnis)
            </p>
            <h2 className="font-display text-lg font-bold text-ink">
              Simulator Hak Akses Berkas per Peran &amp; Divisi
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['administrator', 'Keuangan', 'Operasional', 'SDM', 'R&D'] as RoleKey[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setActiveRole(r)}
                className={`px-3 py-1.5 rounded font-mono text-[11px] font-bold border transition cursor-pointer ${
                  activeRole === r
                    ? 'bg-paper text-[#152223] border-paper'
                    : 'bg-recess text-ink-muted border-rule hover:border-rule-strong'
                }`}
              >
                {r === 'administrator' ? 'Admin' : r}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SAMPLE_SQL_FILES.map((file) => {
            const visible = canRoleSeeFile(activeRole, file);
            return (
              <div
                key={file.id}
                className={`p-3.5 rounded border space-y-2 ${
                  visible
                    ? 'bg-sig-ok/10 border-sig-ok/40'
                    : 'bg-recess/80 border-rule opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold text-ink-dim">{file.dept}</span>
                  {visible ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-sig-ok font-bold">
                      <Eye className="w-3 h-3" /> BOLEH
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-sig-danger font-bold">
                      <EyeOff className="w-3 h-3" /> 403
                    </span>
                  )}
                </div>
                <p className="font-mono text-[11.5px] font-semibold text-ink break-all">
                  {file.name}
                </p>
                <p className="font-mono text-[10px] text-ink-muted">
                  Akses: {file.access}
                </p>
              </div>
            );
          })}
        </div>

        {/* Locked RBAC Matrix */}
        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-rule font-mono text-[10.5px] text-ink-dim uppercase">
                <th className="py-2 px-3">Fitur / Area</th>
                <th className="py-2 px-3 text-sig-info">Administrator</th>
                <th className="py-2 px-3 text-sig-warn">Karyawan (Staff)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule/70">
              {RBAC_MATRIX.map((row) => (
                <tr key={row.feature}>
                  <td className="py-2.5 px-3 font-medium text-ink flex items-center gap-1.5">
                    <Lock className="w-3 h-3 text-ink-dim shrink-0" />
                    {row.feature}
                  </td>
                  <td className="py-2.5 px-3 text-ink-muted">{row.admin}</td>
                  <td className="py-2.5 px-3 text-ink-muted">{row.staff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
