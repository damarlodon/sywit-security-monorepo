import React, { useState } from 'react'
import { X, UserPlus, CheckCircle2, Copy } from 'lucide-react'
import { apiRequest } from '../api'

const DEPARTMENTS = ['Keuangan', 'SDM', 'Operasional', 'R&D']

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
              <p className="text-xs text-slate-500">Kunci MFA TOTP dibuat otomatis untuk login aman</p>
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
            {createdInfo.mfa_setup?.qr_code && (
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 inline-flex flex-col items-center gap-2">
                <img
                  src={createdInfo.mfa_setup.qr_code}
                  alt="QR Code MFA"
                  className="w-36 h-36 rounded-lg bg-white p-1.5 border border-slate-200"
                />
                <div className="flex items-center gap-1.5 text-xs font-mono text-slate-700 bg-white px-2.5 py-1 rounded-md border border-slate-200">
                  <span>{createdInfo.mfa_setup.secret}</span>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(createdInfo.mfa_setup.secret)}
                    className="text-sywit-600 hover:text-sywit-700"
                    title="Salin secret"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">Berikan QR / secret ini untuk Google/Microsoft Authenticator</p>
              </div>
            )}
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
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
                />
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
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ekstensi</label>
                <input
                  type="text"
                  value={form.extension}
                  onChange={(e) => setForm({ ...form, extension: e.target.value })}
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
