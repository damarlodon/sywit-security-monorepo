import React, { useEffect, useState } from 'react'
import { Lock, ShieldCheck, RefreshCw, Copy, CheckCircle2, AlertTriangle } from 'lucide-react'
import { apiRequest } from '../api'

export default function SettingsPage({ user, securityMode, onDataChanged }) {
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwMsg, setPwMsg] = useState(null)
  const [pwLoading, setPwLoading] = useState(false)

  const [mfaInfo, setMfaInfo] = useState(null)
  const [mfaMsg, setMfaMsg] = useState('')
  const [resetting, setResetting] = useState(false)

  useEffect(() => {
    apiRequest('/api/account/mfa')
      .then((res) => setMfaInfo(res))
      .catch(() => {})
  }, [])

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setPwMsg(null)
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: 'error', text: 'Konfirmasi password baru tidak cocok.' })
      return
    }
    setPwLoading(true)
    try {
      const res = await apiRequest('/api/account/password', {
        method: 'PUT',
        body: JSON.stringify({
          old_password: oldPassword,
          new_password: newPassword,
        }),
      })
      setPwMsg({ type: 'success', text: res.message })
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
      if (onDataChanged) onDataChanged()
    } catch (err) {
      setPwMsg({ type: 'error', text: err.message })
    } finally {
      setPwLoading(false)
    }
  }

  const handleResetMfa = async () => {
    if (!window.confirm('Buat ulang kunci MFA Authenticator? Anda harus memindai ulang QR Code.')) return
    setResetting(true)
    setMfaMsg('')
    try {
      const res = await apiRequest('/api/account/mfa/reset', { method: 'POST' })
      setMfaInfo(res)
      setMfaMsg(res.message)
      if (onDataChanged) onDataChanged()
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-slate-900">Pengaturan Akun</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola password pribadi dan autentikasi dua faktor (TOTP) untuk akun {user?.email}.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
            securityMode === 'secure'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}
        >
          {securityMode === 'secure' ? (
            <ShieldCheck className="w-4 h-4" />
          ) : (
            <AlertTriangle className="w-4 h-4" />
          )}
          SECURITY_MODE={securityMode}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Password Change */}
        <form onSubmit={handlePasswordSubmit} className="sywit-card p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sywit-50 text-sywit-600 flex items-center justify-center">
              <Lock className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-slate-900">Ganti Password Mandiri</h2>
              <p className="text-xs text-slate-500">Password dienkripsi menggunakan bcrypt</p>
            </div>
          </div>

          {pwMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                pwMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {pwMsg.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span>{pwMsg.text}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password Lama</label>
            <input
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password Baru</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Konfirmasi Password Baru
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
            />
          </div>

          <button
            type="submit"
            disabled={pwLoading}
            className="w-full py-2.5 rounded-xl bg-sywit-600 hover:bg-sywit-700 disabled:opacity-60 text-white text-sm font-semibold shadow-blueBtn"
          >
            {pwLoading ? 'Menyimpan...' : 'Simpan Password Baru'}
          </button>
        </form>

        {/* MFA Setup & QR */}
        <div className="sywit-card p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
              <div>
                <h2 className="text-[16px] font-bold text-slate-900">Keamanan MFA (TOTP)</h2>
                <p className="text-xs text-slate-500">Google / Microsoft Authenticator</p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
              {mfaInfo?.is_mfa_enabled ? 'Aktif' : 'Nonaktif'}
            </span>
          </div>

          {mfaMsg && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-medium">
              {mfaMsg}
            </div>
          )}

          {mfaInfo && (
            <div className="p-4 rounded-2xl bg-[#F8FAFE] border border-[#E5ECF6] flex flex-col sm:flex-row items-center gap-4">
              <img
                src={mfaInfo.qr_code}
                alt="QR Code Authenticator"
                className="w-36 h-36 rounded-xl bg-white p-2 border border-slate-200 shrink-0"
              />
              <div className="space-y-2 text-center sm:text-left min-w-0">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Pindai QR Code ini menggunakan aplikasi <b>Google Authenticator</b> atau{' '}
                  <b>Microsoft Authenticator</b> untuk memperoleh kode 6 digit saat mode{' '}
                  <code className="bg-slate-200/70 px-1 rounded">secure</code> aktif.
                </p>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-800 max-w-full">
                  <span className="truncate">{mfaInfo.secret}</span>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(mfaInfo.secret)}
                    className="text-sywit-600 hover:text-sywit-700 shrink-0"
                    title="Salin Secret Key"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={resetting}
            onClick={handleResetMfa}
            className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700 inline-flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${resetting ? 'animate-spin' : ''}`} />
            {resetting ? 'Mereset...' : 'Reset QR Code Authenticator Pribadi'}
          </button>
        </div>
      </div>
    </div>
  )
}
