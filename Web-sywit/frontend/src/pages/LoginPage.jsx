import React, { useState } from 'react'
import {
  Lock,
  Mail,
  ArrowRight,
  KeyRound,
  QrCode,
  FolderLock,
  BarChart3,
  ShieldCheck,
  Shield,
  ChevronDown,
  X,
  Phone,
} from 'lucide-react'
import SywitLogo from '../components/SywitLogo'
import { apiRequest } from '../api'

export default function LoginPage({ onLoginSuccess }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [helpOpen, setHelpOpen] = useState(false)
  const [helpTopic, setHelpTopic] = useState('it')

  // MFA step state (Opsi B: QR shown ONLY on first-time enrollment / admin reset)
  const [mfaStep, setMfaStep] = useState(false)
  const [mfaEnrollRequired, setMfaEnrollRequired] = useState(false)
  const [mfaToken, setMfaToken] = useState('')
  const [mfaEmail, setMfaEmail] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [qrData, setQrData] = useState(null)

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      if (res.mfa_required) {
        setMfaStep(true)
        setMfaToken(res.mfa_token)
        setMfaEmail(res.email)
        setQrData(null)
        const needEnroll = Boolean(res.mfa_enroll_required)
        setMfaEnrollRequired(needEnroll)
        if (needEnroll) {
          try {
            const qrRes = await apiRequest(
              `/api/auth/mfa/setup?mfa_token=${encodeURIComponent(res.mfa_token)}`
            )
            setQrData(qrRes)
          } catch (qrErr) {
            setError(qrErr.message)
          }
        }
      } else {
        onLoginSuccess(res.user, res.security_mode)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyMfa = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await apiRequest('/api/auth/mfa/verify', {
        method: 'POST',
        body: JSON.stringify({ mfa_token: mfaToken, code: totpCode.trim() }),
      })
      onLoginSuccess(res.user, res.security_mode)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const openHelp = (topic) => {
    setHelpTopic(topic)
    setHelpOpen(true)
  }

  return (
    <div className="min-h-screen flex bg-[#F4F7FC]">
      {/* Left Brand Hero Panel */}
      <div className="hidden lg:flex lg:w-[49%] relative overflow-hidden bg-[#143794] text-white px-11 py-9 flex-col justify-between">
        <img
          src="/login-hero.jpg"
          alt="Sywit Glass Architecture"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0e2d82]/72 via-[#1540a8]/38 to-[#0a1e59]/85" />

        {/* Top-left synced Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <SywitLogo size={40} variant="glass" />
          <div>
            <h1 className="text-[20px] font-bold tracking-tight leading-tight drop-shadow-sm">
              Sywit
            </h1>
            <p className="text-[11.5px] text-blue-100/95 font-medium leading-tight">
              Portal Keuangan &amp; Data Internal
            </p>
          </div>
        </div>

        {/* Center Headline + 3 Frosted Feature Cards */}
        <div className="relative z-10 space-y-6 my-auto py-8 max-w-[460px]">
          <div>
            <h2 className="text-[30px] xl:text-[32px] font-bold leading-[1.22] tracking-tight drop-shadow-sm">
              Sinkronisasi laporan finansial, berkas kerja, dan kolaborasi tim dalam satu pintu.
            </h2>
            <p className="text-[14px] text-blue-100/90 mt-3 font-medium">
              Akses terpusat untuk seluruh divisi perusahaan.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3.5 px-4 py-3.5 rounded-2xl bg-white/[0.12] backdrop-blur-md border border-white/25 shadow-sm">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
                <FolderLock className="w-4.5 h-4.5 text-white" />
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-white leading-snug">
                  Berbagi Berkas Terenkripsi
                </h3>
                <p className="text-[12px] text-blue-100/90 mt-0.5 leading-snug">
                  Penyimpanan aman dan distribusi dokumen antar departemen.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 px-4 py-3.5 rounded-2xl bg-white/[0.12] backdrop-blur-md border border-white/25 shadow-sm">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
                <BarChart3 className="w-4.5 h-4.5 text-white" />
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-white leading-snug">
                  Laporan Penjualan &amp; Keuangan
                </h3>
                <p className="text-[12px] text-blue-100/90 mt-0.5 leading-snug">
                  Rekapitulasi omzet dan kompilasi data operasional terpadu.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 px-4 py-3.5 rounded-2xl bg-white/[0.12] backdrop-blur-md border border-white/25 shadow-sm">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4.5 h-4.5 text-white" />
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-white leading-snug">
                  Keamanan Berlapis (MFA)
                </h3>
                <p className="text-[12px] text-blue-100/90 mt-0.5 leading-snug">
                  Dilindungi verifikasi TOTP dan kontrol akses internal.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-left Copyright */}
        <div className="relative z-10 text-[12px] text-blue-100/80">
          © 2026 Sywit • Portal Kerja Internal • Semua hak cipta dilindungi.
        </div>
      </div>

      {/* Right Auth Column */}
      <div className="flex-1 flex flex-col justify-between px-6 sm:px-10 py-7 bg-[#F5F8FD]">
        {/* Top-Right Utility Bar */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 text-[12px]">
          <div className="flex lg:hidden items-center gap-2.5">
            <SywitLogo size={34} />
            <div>
              <div className="text-sm font-bold text-slate-900 leading-none">Sywit</div>
              <div className="text-[10px] text-slate-500">Portal Internal</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200/80 text-slate-600 text-[11.5px] font-medium shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <Lock className="w-3 h-3 text-slate-400" />
              Jaringan Internal • Akses Terbatas
            </span>
            <button
              type="button"
              onClick={() => openHelp('it')}
              className="px-2.5 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 font-medium text-[11.5px] transition-colors"
            >
              Bantuan IT
            </button>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-slate-700 text-[11.5px] font-medium shadow-sm">
              <span>Bahasa: Indonesia</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </div>
          </div>
        </div>

        {/* Centered Login Card */}
        <div className="flex-1 flex items-center justify-center py-6">
          <div className="w-full max-w-[408px] bg-white border border-[#E5ECF6] rounded-[24px] shadow-[0_18px_45px_-20px_rgba(15,23,42,0.16)] px-8 py-9">
            {!mfaStep ? (
              <>
                <div className="text-center mb-6">
                  <SywitLogo size={54} variant="soft" className="mx-auto mb-4 rounded-2xl" />
                  <h2 className="text-[24px] font-bold text-slate-900 tracking-tight leading-tight">
                    Masuk ke Portal
                  </h2>
                  <p className="text-[12.5px] text-slate-500 mt-1">
                    Portal Keuangan &amp; Data Internal Perusahaan
                  </p>
                </div>

                {error && (
                  <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                    {error}
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                      Email Perusahaan
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@sywit.id"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600 transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[12px] font-semibold text-slate-700">
                        Kata Sandi
                      </label>
                      <button
                        type="button"
                        onClick={() => openHelp('forgot')}
                        className="text-[11.5px] font-semibold text-sywit-600 hover:text-sywit-700"
                      >
                        Lupa kata sandi?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600 transition-colors"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-[12px] text-slate-600 cursor-pointer select-none pt-0.5">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-sywit-600 focus:ring-sywit-600/25 accent-[#2563EB]"
                    />
                    <span>Ingat sesi di perangkat ini</span>
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-[13.5px] font-semibold shadow-blueBtn inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    {loading ? 'Memproses...' : 'Masuk ke Portal'}
                    {!loading && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>

                {/* Security Notice Box */}
                <div className="mt-5 p-3.5 rounded-xl bg-[#F4F8FF] border border-[#DCE7FA] flex items-start gap-2.5">
                  <Shield className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                  <div className="text-[11.5px] text-slate-600 leading-relaxed">
                    <span className="font-bold text-slate-800 block mb-0.5">
                      Pemberitahuan Keamanan:
                    </span>
                    Sesi masuk memerlukan verifikasi Multi-Factor Authentication (MFA) TOTP pada
                    langkah berikutnya.
                  </div>
                </div>

                {/* Helpdesk line */}
                <div className="mt-5 pt-4 border-t border-slate-100 text-center text-[11.5px] text-slate-500 leading-relaxed">
                  Mengalami kendala masuk?
                  <br />
                  Hubungi IT Helpdesk di{' '}
                  <span className="font-semibold text-slate-700">Ext. 100</span> atau{' '}
                  <span className="font-semibold text-slate-700">helpdesk@sywit.id</span>
                </div>
              </>
            ) : (
              <>
                <div className="text-center mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-[#EEF4FC] border border-[#DCE7F7] text-[#2563EB] flex items-center justify-center mx-auto mb-3">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {mfaEnrollRequired ? 'Pendaftaran MFA Baru' : 'Verifikasi MFA (TOTP)'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {mfaEnrollRequired ? (
                      <>
                        Pindai QR di Google/Microsoft Authenticator untuk{' '}
                        <span className="font-semibold text-slate-700">{mfaEmail}</span>, lalu
                        masukkan 6 digit OTP untuk mengunci akun.
                      </>
                    ) : (
                      <>
                        Masukkan kode 6 digit dari aplikasi Authenticator untuk{' '}
                        <span className="font-semibold text-slate-700">{mfaEmail}</span>.
                      </>
                    )}
                  </p>
                </div>

                {mfaEnrollRequired && qrData && (
                  <div className="mb-4 p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-center space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
                      <QrCode className="w-3.5 h-3.5" />
                      Scan QR Ini (Hanya Tampil Sekali Sebelum Terkunci)
                    </div>
                    <img
                      src={qrData.qr_code}
                      alt="MFA QR Code"
                      className="w-36 h-36 mx-auto rounded-lg bg-white p-1.5 border border-amber-200"
                    />
                    <div className="text-[11px] font-mono text-slate-700 break-all bg-white px-2.5 py-1 rounded border border-amber-100">
                      Secret: <span className="font-bold text-slate-900">{qrData.secret}</span>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                    {error}
                  </div>
                )}

                <form onSubmit={handleVerifyMfa} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Kode 6 Digit Authenticator
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      className="w-full text-center tracking-[0.55em] font-mono text-xl font-bold py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading || totpCode.length !== 6}
                    className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold shadow-blueBtn"
                  >
                    {loading ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
                  </button>
                </form>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                  {!mfaEnrollRequired && (
                    <p className="text-[11px] text-slate-500 text-center bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2">
                      QR Code sudah terkunci demi keamanan. HP hilang atau ganti perangkat? Hubungi
                      Administrator untuk <strong>Reset Kunci MFA</strong>.
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setMfaStep(false)
                      setMfaEnrollRequired(false)
                      setTotpCode('')
                      setQrData(null)
                      setError('')
                    }}
                    className="w-full text-center text-xs text-slate-500 hover:text-slate-700 font-medium"
                  >
                    ← Kembali ke halaman login
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Bottom-Right Footer */}
        <div className="flex items-center justify-center lg:justify-end text-[11.5px] text-slate-500">
          Versi 1.2.0 • Kebijakan Keamanan Internal
        </div>
      </div>

      {/* Compact IT Helpdesk / Forgot Password Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-sywit-600 flex items-center justify-center">
                  <Phone className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  {helpTopic === 'forgot' ? 'Reset Kata Sandi' : 'Bantuan IT Helpdesk'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {helpTopic === 'forgot'
                ? 'Demi keamanan internal, pengaturan ulang kata sandi atau kunci MFA dilakukan melalui verifikasi Administrator di Direktori Karyawan.'
                : 'Jika mengalami kendala akses jaringan internal, login, atau perangkat Authenticator hilang, silakan hubungi tim IT.'}
            </p>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-mono text-slate-700 space-y-1">
              <div>Ext. Telepon : 100</div>
              <div>Email        : helpdesk@sywit.id</div>
            </div>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="w-full py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
