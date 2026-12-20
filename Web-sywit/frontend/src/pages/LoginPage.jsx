import React, { useState } from 'react'
import { ShieldCheck, Lock, Mail, ArrowRight, KeyRound, QrCode, AlertTriangle } from 'lucide-react'
import SywitLogo from '../components/SywitLogo'
import { apiRequest } from '../api'

export default function LoginPage({ onLoginSuccess, securityMode }) {
  const [email, setEmail] = useState('damar@sywit.id')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // MFA step state
  const [mfaStep, setMfaStep] = useState(false)
  const [mfaToken, setMfaToken] = useState('')
  const [mfaEmail, setMfaEmail] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [qrData, setQrData] = useState(null)
  const [showQr, setShowQr] = useState(false)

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
      } else {
        onLoginSuccess(res.user, res.security_mode)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleLoadQr = async () => {
    if (showQr) {
      setShowQr(false)
      return
    }
    try {
      const res = await apiRequest(`/api/auth/mfa/setup?mfa_token=${encodeURIComponent(mfaToken)}`)
      setQrData(res)
      setShowQr(true)
    } catch (err) {
      setError(err.message)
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

  return (
    <div className="min-h-screen bg-[#F4F7FC] flex">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-[46%] bg-gradient-to-br from-[#1D4ED8] via-[#2563EB] to-[#3B82F6] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 -left-24 w-[420px] h-[420px] rounded-full bg-sky-300/15 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur border border-white/25 flex items-center justify-center">
            <SywitLogo size={38} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Sywit</h1>
            <p className="text-xs text-blue-100 font-medium">Portal Keuangan &amp; Data Internal</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <h2 className="text-3xl font-bold leading-snug tracking-tight">
            Sinkronisasi laporan finansial, berkas kerja, dan kolaborasi tim dalam satu pintu.
          </h2>
          <p className="text-sm text-blue-100/90 leading-relaxed">
            Akses repositori dokumen antar departemen, pantau realisasi omzet kuartalan, dan kelola
            keamanan akun dengan autentikasi dua faktor (TOTP) terintegrasi.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm">
              <div className="text-lg font-bold">2.000+</div>
              <div className="text-xs text-blue-100 mt-0.5">Rekam Data Penjualan</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm">
              <div className="text-lg font-bold">TOTP MFA</div>
              <div className="text-xs text-blue-100 mt-0.5">Google / MS Authenticator</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-blue-100/80">
          <span>© 2026 Sywit (Sync Duit) Internal Workspace</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 border border-white/20 font-semibold text-white">
            {securityMode === 'secure' ? (
              <ShieldCheck className="w-3.5 h-3.5" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-200" />
            )}
            Mode: {securityMode}
          </span>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[430px] bg-white border border-[#E5ECF6] rounded-3xl shadow-card p-8 sm:p-9">
          <div className="flex lg:hidden items-center gap-3 mb-6">
            <SywitLogo size={36} />
            <div>
              <div className="text-lg font-bold text-slate-900">Sywit</div>
              <div className="text-[11px] text-slate-500">Portal Keuangan &amp; Data Internal</div>
            </div>
          </div>

          {!mfaStep ? (
            <>
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Masuk ke Workspace</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Gunakan akun perusahaan Anda untuk melanjutkan.
                </p>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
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
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password Anda"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3 rounded-xl bg-sywit-600 hover:bg-sywit-700 disabled:opacity-60 text-white text-sm font-semibold shadow-blueBtn inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {loading ? 'Memproses...' : 'Masuk ke Portal'}
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Akun Demo Admin:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('damar@sywit.id')
                      setPassword('AdminSywit2026!')
                    }}
                    className="font-semibold text-sywit-600 hover:text-sywit-700"
                  >
                    Isi Otomatis
                  </button>
                </div>
                <div className="text-[11px] font-mono bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-slate-600">
                  damar@sywit.id / AdminSywit2026!
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span>Mode Keamanan Lab</span>
                  <span
                    className={`font-semibold px-2 py-0.5 rounded-full ${
                      securityMode === 'secure'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    SECURITY_MODE={securityMode}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="mb-6">
                <div className="w-11 h-11 rounded-2xl bg-sywit-50 text-sywit-600 flex items-center justify-center mb-3">
                  <KeyRound className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">Verifikasi MFA (TOTP)</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Masukkan kode 6 digit dari aplikasi Authenticator untuk{' '}
                  <span className="font-semibold text-slate-700">{mfaEmail}</span>.
                </p>
              </div>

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
                  className="w-full py-3 rounded-xl bg-sywit-600 hover:bg-sywit-700 disabled:opacity-60 text-white text-sm font-semibold shadow-blueBtn"
                >
                  {loading ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                <button
                  type="button"
                  onClick={handleLoadQr}
                  className="w-full py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  {showQr ? 'Sembunyikan QR Setup' : 'Tampilkan QR Code Setup Pertama'}
                </button>

                {showQr && qrData && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
                    <img
                      src={qrData.qr_code}
                      alt="MFA QR Code"
                      className="w-36 h-36 mx-auto rounded-lg bg-white p-1 border border-slate-200"
                    />
                    <div className="text-[11px] font-mono text-slate-600 break-all">
                      Secret: <span className="font-bold text-slate-900">{qrData.secret}</span>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMfaStep(false)
                    setTotpCode('')
                    setShowQr(false)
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
    </div>
  )
}
