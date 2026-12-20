import { useEffect, useState } from 'react';
import {
  KeyRound,
  Smartphone,
  Server,
  Clock,
  ShieldCheck,
  ShieldAlert,
  WifiOff,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { ARCH_META, type SecurityMode } from '../data/architecture';
import { generateTotpDetailed, type TotpStepResult } from '../utils/totp';

interface MfaLabTabProps {
  securityMode: SecurityMode;
}

export default function MfaLabTab({ securityMode }: MfaLabTabProps) {
  const [secret, setSecret] = useState(ARCH_META.seedAdmin.totpSecret);
  const [totp, setTotp] = useState<TotpStepResult | null>(null);
  const [userInput, setUserInput] = useState('');
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'ok' | 'fail'>('idle');

  useEffect(() => {
    let active = true;
    const tick = async () => {
      try {
        const res = await generateTotpDetailed(secret);
        if (active) setTotp(res);
      } catch {
        if (active) setTotp(null);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [secret]);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!totp) return;
    setVerifyStatus(userInput.trim() === totp.code ? 'ok' : 'fail');
  };

  const pct = totp ? (totp.remainingSec / 30) * 100 : 100;

  return (
    <div className="space-y-5">
      {/* Top Explainer Banner */}
      <div className="workbench-panel reg-corners p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-8 space-y-2">
          <p className="font-mono text-[10.5px] uppercase tracking-widest text-sig-ok">
            RFC 6238 · Time-Based One-Time Password (TOTP)
          </p>
          <h2 className="font-display text-xl font-bold text-ink">
            Kenapa Microsoft / Google Authenticator Bisa Terhubung Tanpa Internet?
          </h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            HP Anda <strong className="text-ink">tidak pernah menghubungi server Sywit</strong> saat
            membuat 6 digit kode! Kedua belah pihak hanya menyimpan{' '}
            <strong className="text-sig-warn">1 rahasia bersama (Secret Base32)</strong> yang
            dibagikan sekali lewat QR Code saat setup, lalu menghitung rumus matematika yang sama
            menggunakan <strong className="text-ink">jam saat ini (UTC tiap 30 detik)</strong>.
          </p>
        </div>
        <div className="lg:col-span-4 p-3.5 rounded bg-recess border border-rule flex items-start gap-3">
          <WifiOff className="w-5 h-5 text-sig-warn shrink-0 mt-0.5" />
          <div className="text-xs text-ink-muted leading-relaxed">
            <p className="font-mono font-bold text-ink mb-0.5">100% Offline Verification</p>
            Bahkan dalam mode pesawat, kode HP tetap sama persis dengan kode yang dihitung oleh
            <code className="text-sig-info"> pyotp</code> di container <code className="text-sig-info">sywit-web</code>.
          </div>
        </div>
      </div>

      {/* Live Two-Device Sync Simulation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Phone Authenticator Live Generator */}
        <div className="lg:col-span-5 workbench-panel reg-corners p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-sig-info">
              <Smartphone className="w-4 h-4" /> HP (MS / Google Authenticator)
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-sig-warn">
              <Clock className="w-3.5 h-3.5" /> {totp?.remainingSec ?? 30}s
            </span>
          </div>

          <div className="bg-recess border border-rule rounded p-4 text-center space-y-3">
            <p className="font-mono text-[10.5px] text-ink-dim">
              Contoh Edukasi RFC 6238 ({ARCH_META.seedAdmin.email})
            </p>
            <div className="font-mono text-4xl font-bold tracking-[0.22em] text-sig-ok select-all">
              {totp ? `${totp.code.slice(0, 3)} ${totp.code.slice(3)}` : '--- ---'}
            </div>
            <div className="h-1.5 w-full rounded bg-white/10 overflow-hidden">
              <div
                className="h-full transition-all duration-1000 linear"
                style={{
                  width: `${pct}%`,
                  backgroundColor: (totp?.remainingSec ?? 30) <= 5 ? '#E85656' : '#2CC27E',
                }}
              />
            </div>
            <p className="text-[11px] text-ink-dim">
              Kode di atas <strong>live &amp; asli</strong> (Web Crypto HMAC-SHA1) — cocok dengan HP
              Anda jika secret sama!
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-[10.5px] uppercase tracking-wider text-ink-dim">
              Shared Secret (Base32 — dari QR Code)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={secret}
                onChange={(e) => {
                  setSecret(e.target.value.toUpperCase());
                  setVerifyStatus('idle');
                }}
                className="flex-1 px-3 py-2 rounded bg-recess border border-rule font-mono text-xs text-sig-warn focus:outline-none focus:border-sig-warn"
              />
              <button
                type="button"
                onClick={() => setSecret(ARCH_META.seedAdmin.totpSecret)}
                className="px-3 py-2 rounded bg-board-elevated border border-rule text-[11px] font-mono text-ink-muted hover:text-ink cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Right: Step-by-Step Math Microscope + Server Verification */}
        <div className="lg:col-span-7 workbench-panel reg-corners p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-sig-ok">
              <Server className="w-4 h-4" /> Server Sywit (pyotp Verify)
            </span>
            <span
              className={`font-mono text-[10.5px] px-2 py-0.5 rounded font-bold inline-flex items-center gap-1 ${
                securityMode === 'secure'
                  ? 'bg-sig-ok/20 text-sig-ok'
                  : 'bg-sig-danger/20 text-sig-danger'
              }`}
            >
              {securityMode === 'secure' ? (
                <ShieldCheck className="w-3.5 h-3.5" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5" />
              )}
              {securityMode === 'secure' ? 'MFA WAJIB' : 'MFA DI-BYPASS'}
            </span>
          </div>

          {/* 4-Step Pipeline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-[11px]">
            <div className="p-3 rounded bg-recess border border-rule">
              <p className="text-ink-dim text-[9.5px] mb-1">1. TIME COUNTER = floor(epoch / 30)</p>
              <p className="text-ink font-bold">{totp?.counter ?? '-'}</p>
            </div>
            <div className="p-3 rounded bg-recess border border-rule">
              <p className="text-ink-dim text-[9.5px] mb-1">2. HMAC-SHA1 (secret, counter)</p>
              <p className="text-sig-info truncate" title={totp?.hmacHex}>
                {totp ? `${totp.hmacHex.slice(0, 22)}...` : '-'}
              </p>
            </div>
            <div className="p-3 rounded bg-recess border border-rule">
              <p className="text-ink-dim text-[9.5px] mb-1">3. DYNAMIC TRUNCATE (offset {totp?.offset ?? 0})</p>
              <p className="text-sig-warn font-bold">0x{totp?.truncatedHex ?? '-'}</p>
            </div>
            <div className="p-3 rounded bg-recess border border-rule">
              <p className="text-ink-dim text-[9.5px] mb-1">4. MOD 1.000.000 → 6 DIGIT</p>
              <p className="text-sig-ok font-bold">{totp?.code ?? '-'}</p>
            </div>
          </div>

          {/* Try Verification Form */}
          <form onSubmit={handleVerify} className="pt-2 border-t border-rule space-y-3">
            <label className="block text-xs text-ink-muted">
              Coba ketik kode 6 digit dari panel kiri (atau dari HP Anda) untuk mensimulasikan{' '}
              <code className="font-mono text-sig-info">POST /api/auth/mfa/verify</code>:
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={userInput}
                onChange={(e) => {
                  setUserInput(e.target.value.replace(/\D/g, ''));
                  setVerifyStatus('idle');
                }}
                placeholder="6 digit..."
                className="flex-1 min-w-[160px] px-3.5 py-2.5 rounded bg-recess border border-rule font-mono text-sm tracking-[0.35em] text-ink focus:outline-none focus:border-sig-ok"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-sig-ok text-[#0e1a15] font-mono text-xs font-bold hover:brightness-110 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                VERIFIKASI
              </button>
              <button
                type="button"
                onClick={() => {
                  if (totp) {
                    setUserInput(totp.code);
                    setVerifyStatus('ok');
                  }
                }}
                className="px-3 py-2.5 rounded bg-board-elevated border border-rule text-xs font-mono text-ink-muted hover:text-ink cursor-pointer"
              >
                Isi Otomatis
              </button>
            </div>

            {verifyStatus === 'ok' && (
              <div className="p-2.5 rounded bg-sig-ok/15 border border-sig-ok/40 text-sig-ok text-xs font-mono flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                200 OK — Kode cocok! Server menerbitkan HTTP-only JWT Cookie &amp; set is_online = TRUE.
              </div>
            )}
            {verifyStatus === 'fail' && (
              <div className="p-2.5 rounded bg-sig-danger/15 border border-sig-danger/40 text-sig-danger text-xs font-mono flex items-center gap-2">
                <XCircle className="w-4 h-4 shrink-0" />
                401 Unauthorized — Kode tidak cocok atau sudah berganti jendela 30 detik.
              </div>
            )}
          </form>
        </div>
      </div>

      {/* Mode Comparison Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="workbench-panel reg-corners p-4 border-l-4 border-l-sig-danger space-y-1.5">
          <p className="font-mono text-[11px] font-bold text-sig-danger">
            ALUR SECURITY_MODE=vulnerable
          </p>
          <p className="text-xs text-ink-muted leading-relaxed">
            <code className="text-ink">POST /api/auth/login</code> → Cek email &amp; bcrypt password →{' '}
            <strong className="text-sig-danger">langsung menerbitkan JWT Cookie tanpa MFA</strong>.
            Jika password bocor, penyerang langsung masuk sebagai Administrator.
          </p>
        </div>
        <div className="workbench-panel reg-corners p-4 border-l-4 border-l-sig-ok space-y-1.5">
          <p className="font-mono text-[11px] font-bold text-sig-ok">
            ALUR SECURITY_MODE=secure
          </p>
          <p className="text-xs text-ink-muted leading-relaxed">
            <code className="text-ink">POST /api/auth/login</code> → return{' '}
            <code className="text-sig-ok">mfa_required: true</code> + token sementara (10 menit) →{' '}
            wajib <code className="text-ink">POST /api/auth/mfa/verify</code> (TOTP 6 digit,
            <code className="text-ink"> valid_window=1</code>) → baru menerbitkan JWT Cookie.
          </p>
        </div>
      </div>
    </div>
  );
}
