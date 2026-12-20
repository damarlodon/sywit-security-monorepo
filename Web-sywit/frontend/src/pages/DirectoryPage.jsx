import React, { useCallback, useEffect, useState } from 'react'
import {
  Users,
  Network,
  ShieldCheck,
  Search,
  UserPlus,
  Copy,
  KeyRound,
  Mail,
  Phone,
  MapPin,
  Calendar,
} from 'lucide-react'
import { apiRequest } from '../api'
import Avatar from '../components/Avatar'
import AddUserModal from '../components/AddUserModal'
import { formatDateID } from '../utils/format'

export default function DirectoryPage({
  user,
  departmentFilter,
  onDepartmentChange,
  initialSelectedId,
  onDataChanged,
}) {
  const [data, setData] = useState(null)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('Semua')
  const [selectedUser, setSelectedUser] = useState(null)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [resetResult, setResetResult] = useState(null)

  const isAdmin = user?.role === 'administrator'
  const effectiveDept = isAdmin ? departmentFilter || 'Semua' : user?.department || 'Semua'

  const loadUsers = useCallback(async () => {
    const params = new URLSearchParams({
      department: effectiveDept,
      role,
    })
    if (search.trim()) params.set('search', search.trim())
    const res = await apiRequest(`/api/users?${params.toString()}`)
    setData(res)
    if (res.users?.length) {
      setSelectedUser((prev) => {
        if (initialSelectedId) {
          const match = res.users.find((u) => u.id === initialSelectedId)
          if (match) return match
        }
        if (!prev) return res.users[0]
        return res.users.find((u) => u.id === prev.id) || res.users[0]
      })
    } else {
      setSelectedUser(null)
    }
  }, [effectiveDept, role, search, initialSelectedId])

  useEffect(() => {
    loadUsers().catch(() => {})
  }, [loadUsers])

  const handleResetMfa = async (targetUser) => {
    if (!window.confirm(`Reset kunci MFA Authenticator untuk ${targetUser.full_name}?`)) return
    const res = await apiRequest(`/api/admin/users/${targetUser.id}/reset-mfa`, {
      method: 'POST',
    })
    setResetResult({ userName: targetUser.full_name, ...res })
  }

  const stats = data?.stats

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-slate-900">
            Direktori Karyawan
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Cari kontak rekan kerja, struktur departemen, dan kelola akun internal perusahaan.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sywit-600 hover:bg-sywit-700 text-white text-xs font-semibold shadow-blueBtn transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            + Tambah Akun Karyawan
          </button>
        )}
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="sywit-card p-5">
          <div className="flex items-start justify-between">
            <span className="text-[13px] font-medium text-slate-500">Total Karyawan</span>
            <Users className="w-5 h-5 text-slate-400" />
          </div>
          <div className="mt-2 text-[26px] font-bold text-slate-900">
            {stats?.total_employees ?? 0} Orang
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {effectiveDept === 'Semua'
              ? 'Semua departemen'
              : `Di ${effectiveDept} (dari ${stats?.global_total_employees ?? 0} total)`}
          </p>
        </div>

        <div className="sywit-card p-5">
          <div className="flex items-start justify-between">
            <span className="text-[13px] font-medium text-slate-500">Sedang Online</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1" />
          </div>
          <div className="mt-2 text-[26px] font-bold text-slate-900">
            {stats?.online_count ?? 0} Aktif
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {effectiveDept === 'Semua'
              ? 'Sedang masuk sistem'
              : `Online di ${effectiveDept} (${stats?.global_online_count ?? 0} total)`}
          </p>
        </div>

        <div className="sywit-card p-5">
          <div className="flex items-start justify-between">
            <span className="text-[13px] font-medium text-slate-500">Departemen</span>
            <Network className="w-5 h-5 text-slate-400" />
          </div>
          <div className="mt-2 text-[26px] font-bold text-slate-900">
            {stats?.department_count ?? 0} Divisi
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {effectiveDept === 'Semua'
              ? 'Struktur organisasi'
              : `Dari ${stats?.global_department_count ?? 4} divisi aktif`}
          </p>
        </div>

        <div className="sywit-card p-5">
          <div className="flex items-start justify-between">
            <span className="text-[13px] font-medium text-slate-500">Akun MFA Aktif</span>
            <ShieldCheck className="w-5 h-5 text-slate-400" />
          </div>
          <div className="mt-2 text-[26px] font-bold text-slate-900">
            {stats?.mfa_active_count ?? 0} Terdaftar
          </div>
          <p className="text-xs text-slate-400 mt-1">TOTP terverifikasi</p>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 sywit-card p-5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-[16px] font-bold text-slate-900">Daftar Karyawan</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Saring karyawan..."
                  className="h-9 pl-8 pr-3 rounded-lg bg-[#F4F7FC] border border-[#E5ECF6] text-xs w-48 focus:outline-none focus:bg-white focus:border-sywit-600"
                />
              </div>
              {isAdmin && (
                <select
                  value={effectiveDept}
                  onChange={(e) => onDepartmentChange && onDepartmentChange(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-[#E5ECF6] bg-white text-xs font-medium text-slate-700"
                >
                  <option value="Semua">Departemen: Semua</option>
                  <option value="Keuangan">Keuangan</option>
                  <option value="SDM">SDM</option>
                  <option value="Operasional">Operasional</option>
                  <option value="R&D">R&amp;D</option>
                </select>
              )}
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[#E5ECF6] bg-white text-xs font-medium text-slate-700"
              >
                <option value="Semua">Peran: Semua</option>
                <option value="administrator">Administrator</option>
                <option value="karyawan">Karyawan</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11.5px] font-semibold text-slate-400">
                  <th className="py-2.5 pr-3">Karyawan</th>
                  <th className="py-2.5 px-3">Departemen</th>
                  <th className="py-2.5 px-3">Jabatan</th>
                  <th className="py-2.5 px-3">Peran</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80">
                {(data?.users || []).map((emp) => {
                  const isSelected = selectedUser?.id === emp.id
                  return (
                    <tr
                      key={emp.id}
                      onClick={() => setSelectedUser(emp)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50/70'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <Avatar name={emp.full_name} size="md" showStatus isOnline={emp.is_online} />
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-slate-900 truncate">{emp.full_name}</p>
                            <p className="text-[11.5px] text-slate-500 truncate">{emp.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[12.5px] text-slate-700">{emp.department}</td>
                      <td className="py-3 px-3 text-[12.5px] text-slate-600">{emp.job_title}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            emp.role === 'administrator'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200/70'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {emp.role}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            emp.is_online
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              emp.is_online ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {emp.is_online ? 'Online' : 'Offline'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Detail Panel */}
        <div className="xl:col-span-4 space-y-5">
          {selectedUser && (
            <div className="sywit-card p-5">
              <h3 className="text-[15px] font-bold text-slate-900 mb-4">Detail Karyawan</h3>
              <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
                <Avatar name={selectedUser.full_name} size="xl" showStatus isOnline={selectedUser.is_online} />
                <div className="min-w-0">
                  <h4 className="text-[15px] font-bold text-slate-900 truncate">{selectedUser.full_name}</h4>
                  <p className="text-xs text-slate-500">
                    {selectedUser.job_title} · {selectedUser.department}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                      selectedUser.is_online ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${selectedUser.is_online ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    {selectedUser.is_online ? 'Online' : 'Offline'}
                  </span>
                </div>
              </div>

              <div className="py-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 inline-flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> Email</span>
                  <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                    {selectedUser.email}
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(selectedUser.email)}
                      className="text-slate-400 hover:text-sywit-600"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 inline-flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> Ekstensi</span>
                  <span className="font-semibold text-slate-800">{selectedUser.extension}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 inline-flex items-center gap-2"><MapPin className="w-3.5 h-3.5" /> Lokasi</span>
                  <span className="font-semibold text-slate-800">{selectedUser.location}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 inline-flex items-center gap-2"><Calendar className="w-3.5 h-3.5" /> Bergabung</span>
                  <span className="font-semibold text-slate-800">{formatDateID(selectedUser.created_at)}</span>
                </div>
              </div>

              {isAdmin && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleResetMfa(selectedUser)}
                    className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-sywit-600" />
                    Reset Kunci MFA Karyawan
                  </button>
                </div>
              )}

              {resetResult && (
                <div className="mt-4 p-3 rounded-xl bg-blue-50 border border-blue-200 text-center space-y-2">
                  <p className="text-xs font-semibold text-blue-900">
                    QR MFA Baru — {resetResult.userName}
                  </p>
                  <img src={resetResult.qr_code} alt="Reset MFA QR" className="w-28 h-28 mx-auto rounded-lg bg-white p-1 border border-blue-100" />
                  <p className="text-[11px] font-mono text-blue-800">{resetResult.secret}</p>
                </div>
              )}
            </div>
          )}

          {/* Department Summary Bars */}
          <div className="sywit-card p-5">
            <h3 className="text-[15px] font-bold text-slate-900 mb-3.5">Ringkasan Departemen</h3>
            <div className="space-y-3">
              {(data?.department_summary || []).map((item) => (
                <div key={item.department}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">{item.department}</span>
                    <span className="text-slate-500">
                      <span className="font-semibold text-slate-800">{item.count} Orang</span> {item.percent}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-sywit-600"
                      style={{ width: `${Math.max(8, item.percent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <AddUserModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onCreated={() => {
          loadUsers()
          if (onDataChanged) onDataChanged()
        }}
      />
    </div>
  )
}
