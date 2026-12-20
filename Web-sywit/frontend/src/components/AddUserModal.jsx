import React, { useState } from 'react'
import { X, UserPlus, CheckCircle2, ShieldCheck, Check, Circle } from 'lucide-react'
import { apiRequest } from '../api'

const DEPARTMENTS = ['Keuangan', 'SDM', 'Operasional', 'R&D']

function getPasswordChecks(pw) {
  return [
    { label: 'Min. 8 karakter', ok: pw.length >= 8 },
    { label: 'Huruf besar (A-Z)', ok: /[A-Z]/.test(pw) },
    { label: 'Huruf kecil (a-z)', ok: /[a-z]/.test(pw) },
    { label: 'Angka (0-9)', ok: /\d/.test(pw) },
    { label: 'Simbol (!@#$%...)', ok: /[^A-Za-z0-9]/.test(pw) },
  ]
}

export default function AddUserModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    department: 'Keuangan',
    role: 'karyawan',
    job_title: 'Staff Internal',
    extension: 'Ext. 220',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [createdInfo, setCreatedInfo] = useState(null)

  if (!open) return null

  const handleClose = () => {
    setError('')
    setCreatedInfo(null)
    setForm({
      full_name: '',
      email: '',
      password: '',
      department: 'Keuangan',
      role: 'karyawan',
      job_title: 'Staff Internal',
      extension: 'Ext. 220',
    })
    onClose()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const res = await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify(form),
      })
      setCreatedInfo(res)
      if (onCreated) onCreated(res)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]">
      <div className="w-full max-w-lg bg-white border border-[#E5ECF6] rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sywit-50 text-sywit-600 flex items-center justify-center">
              <UserPlus className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Tambah Akun Karyawan</h3>
              <p className="text-xs text-slate-500">Karyawan wajib daftar MFA sendiri saat login pertama (Opsi B)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {createdInfo ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">Akun Berhasil Dibuat!</h4>
              <p className="text-xs text-slate-500 mt-1">
                {createdInfo.user.full_name} ({createdInfo.user.email}) · {createdInfo.user.department}
              </p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-left space-y-1.5 max-w-sm mx-auto">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Menunggu Pendaftaran MFA Mandiri</span>
              </div>
              <p className="text-[11.5px] text-amber-800 leading-relaxed">
                Demi keamanan, QR Code &amp; secret Authenticator tidak ditampilkan kepada Admin.
                Saat <strong>{createdInfo.user.full_name}</strong> login pertama kali, sistem otomatis
                meminta scan QR &amp; verifikasi 6 digit OTP di perangkat miliknya.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2.5 rounded-xl bg-sywit-600 hover:bg-sywit-700 text-white text-sm font-semibold"
              >
                Selesai
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="cth. Rizal Hidayat"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Perusahaan</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="rizal@sywit.id"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password Awal</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min. 8 karakter (huruf besar, kecil, angka, simbol)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
                />
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  {getPasswordChecks(form.password).map((rule) => (
                    <span
                      key={rule.label}
                      className={`inline-flex items-center gap-1 text-[10.5px] font-medium ${
                        rule.ok ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {rule.ok ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Circle className="w-2.5 h-2.5" />
                      )}
                      {rule.label}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Departemen</label>
                <select
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Peran (Role)</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
                >
                  <option value="karyawan">Karyawan</option>
                  <option value="administrator">Administrator</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Jabatan</label>
                <input
                  type="text"
                  value={form.job_title}
                  onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ekstensi Telepon</label>
                <input
                  type="text"
                  value={form.extension}
                  onChange={(e) => setForm({ ...form, extension: e.target.value })}
                  placeholder="cth. Ext. 220"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-sywit-600 hover:bg-sywit-700 disabled:opacity-60 text-white text-sm font-semibold shadow-blueBtn"
              >
                {submitting ? 'Menyimpan...' : 'Buat Akun'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
