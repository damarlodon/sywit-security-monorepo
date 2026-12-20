import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  TrendingUp,
  FileText,
  HardDrive,
  Users,
  Folder,
  UploadCloud,
  Download,
  Search,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { apiRequest } from '../api'
import FileIcon from '../components/FileIcon'
import Avatar from '../components/Avatar'
import {
  formatDateID,
  formatFileSize,
  formatIDR,
  formatRelativeTime,
  getDeptBadge,
} from '../utils/format'

const DEPT_TABS = ['Semua', 'Keuangan', 'SDM', 'Operasional', 'R&D']
const UPLOAD_DEPTS = ['Keuangan', 'SDM', 'Operasional', 'R&D']

export default function DashboardPage({
  user,
  departmentFilter,
  onDepartmentChange,
  onNavigate,
  onOpenContact,
  onDataChanged,
}) {
  const [data, setData] = useState(null)
  const [contactSearch, setContactSearch] = useState('')

  // Quick upload state
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploadDept, setUploadDept] = useState(
    user?.role === 'administrator' ? 'Keuangan' : user?.department || 'Keuangan'
  )
  const [accessLevel, setAccessLevel] = useState('semua_karyawan')
  const [dragActive, setDragActive] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState(null)
  const fileInputRef = useRef(null)

  const isAdmin = user?.role === 'administrator'
  const effectiveDept = isAdmin ? departmentFilter || 'Semua' : user?.department || 'Semua'

  useEffect(() => {
    if (isAdmin && departmentFilter && departmentFilter !== 'Semua') {
      setUploadDept(departmentFilter)
    }
  }, [departmentFilter, isAdmin])

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiRequest(
        `/api/dashboard?department=${encodeURIComponent(effectiveDept)}`
      )
      setData(res)
    } catch {
      // silent
    }
  }, [effectiveDept])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0])
      setUploadMsg(null)
    }
  }

  const handleQuickUpload = async (e) => {
    e.preventDefault()
    if (!selectedFile) {
      setUploadMsg({ type: 'error', text: 'Pilih berkas terlebih dahulu.' })
      return
    }
    setUploading(true)
    setUploadMsg(null)
    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('department', uploadDept)
      formData.append('access_level', accessLevel)
      await apiRequest('/api/files/upload', {
        method: 'POST',
        body: formData,
      })
      setUploadMsg({ type: 'success', text: `"${selectedFile.name}" berhasil dibagikan.` })
      setSelectedFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      await loadDashboard()
      if (onDataChanged) onDataChanged()
    } catch (err) {
      setUploadMsg({ type: 'error', text: err.message })
    } finally {
      setUploading(false)
    }
  }

  const kpis = data?.kpis
  const filteredContacts = (data?.quick_contacts || []).filter((c) => {
    if (!contactSearch.trim()) return true
    const q = contactSearch.toLowerCase()
    return (
      c.full_name.toLowerCase().includes(q) ||
      c.department.toLowerCase().includes(q) ||
      c.job_title.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-5">
      {/* Row 1: KPI Cards (4 full cards for Admin, 2 compact for Karyawan per PRD) */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${isAdmin ? 'xl:grid-cols-4' : 'xl:grid-cols-2'} gap-4`}>
        {isAdmin ? (
          <>
            <div className="sywit-card p-5 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <span className="text-[13px] font-medium text-slate-500">Total Penjualan Bulanan</span>
                <TrendingUp className="w-5 h-5 text-slate-400" />
              </div>
              <div className="mt-2.5 text-[24px] font-bold tracking-tight text-slate-900">
                {formatIDR(kpis?.monthly_sales_idr || 428500000)}
              </div>
              <div className="mt-3">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                  {kpis?.monthly_sales_growth || '+14.2%'} dari bulan lalu
                </span>
              </div>
            </div>

            <div className="sywit-card p-5 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <span className="text-[13px] font-medium text-slate-500">File Dibagikan</span>
                <FileText className="w-5 h-5 text-slate-400" />
              </div>
              <div className="mt-2.5 text-[24px] font-bold tracking-tight text-slate-900">
                {kpis?.total_files ?? 0} Dokumen
              </div>
              <div className="mt-3">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                  {kpis?.total_files_badge || '+8.5% minggu ini'}
                </span>
                {effectiveDept !== 'Semua' && (
                  <span className="ml-2 text-[11px] text-slate-400">
                    dari {kpis?.global_total_files ?? 0} total
                  </span>
                )}
              </div>
            </div>

            <div className="sywit-card p-5 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <span className="text-[13px] font-medium text-slate-500">Penyimpanan Tim</span>
                <HardDrive className="w-5 h-5 text-slate-400" />
              </div>
              <div className="mt-2.5 text-[24px] font-bold tracking-tight text-slate-900">
                {kpis?.storage_used_mb ?? 0} MB{' '}
                <span className="text-base font-medium text-slate-400">/ 2.0 GB</span>
              </div>
              <div className="mt-2.5 space-y-1.5">
                <div className="text-[11px] font-medium text-slate-500">
                  {kpis?.storage_percent ?? 60}% Terpakai · Kapasitas Bersama
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sywit-600 transition-all"
                    style={{ width: `${kpis?.storage_percent ?? 60}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="sywit-card p-5 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <span className="text-[13px] font-medium text-slate-500">Karyawan Online</span>
                <Users className="w-5 h-5 text-slate-400" />
              </div>
              <div className="mt-2.5 text-[24px] font-bold tracking-tight text-slate-900">
                {kpis?.online_users ?? 0} Karyawan Aktif
              </div>
              <div className="mt-3">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                  Dari {kpis?.total_users ?? 0} akun{effectiveDept !== 'Semua' ? ` di ${effectiveDept}` : ' terdaftar'}
                </span>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="sywit-card p-5">
              <div className="flex items-start justify-between">
                <span className="text-[13px] font-medium text-slate-500">
                  Total Berkas Departemen ({user?.department})
                </span>
                <FileText className="w-5 h-5 text-slate-400" />
              </div>
              <div className="mt-2 text-[26px] font-bold text-slate-900">
                {kpis?.dept_files_count ?? 0} Dokumen
              </div>
            </div>
            <div className="sywit-card p-5">
              <div className="flex items-start justify-between">
                <span className="text-[13px] font-medium text-slate-500">Aktivitas Pribadi</span>
                <Users className="w-5 h-5 text-slate-400" />
              </div>
              <div className="mt-2 text-[26px] font-bold text-slate-900">
                {kpis?.my_activities_count ?? 0} Log Tercatat
              </div>
            </div>
          </>
        )}
      </div>

      {/* Row 2: Storage & Recent Files (left) + Quick Upload (right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 sywit-card p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
            <h2 className="text-[16px] font-bold text-slate-900">
              Ruang Penyimpanan &amp; Berbagi Data
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('files')}
              className="px-3.5 py-1.5 rounded-lg bg-sywit-50 hover:bg-sywit-100 text-sywit-600 text-xs font-semibold transition-colors"
            >
              Kelola Semua Berkas →
            </button>
          </div>

          {/* Department Tabs — synchronized with Topbar filter for Admin; scoped for Karyawan */}
          {isAdmin && (
            <div className="flex items-center gap-5 border-b border-slate-100 mb-4 overflow-x-auto">
              {DEPT_TABS.map((tab) => {
                const active = effectiveDept === tab
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => onDepartmentChange && onDepartmentChange(tab)}
                    className={`pb-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
                      active
                        ? 'text-sywit-600 border-sywit-600'
                        : 'text-slate-500 border-transparent hover:text-slate-800'
                    }`}
                  >
                    {tab === 'Semua' ? 'Semua File' : tab}
                  </button>
                )
              })}
            </div>
          )}

          {/* Folder Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            {(data?.folder_summary || []).map((folder) => {
              const isSelected = effectiveDept === folder.department
              return (
                <button
                  key={folder.name}
                  type="button"
                  onClick={() => {
                    if (isAdmin && onDepartmentChange) onDepartmentChange(folder.department)
                    onNavigate('files')
                  }}
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-blue-50/70 border-sywit-500 ring-1 ring-sywit-500/30'
                      : 'bg-[#F8FAFE] border-[#E5ECF6] hover:border-sywit-200 hover:bg-blue-50/40'
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-100/80 text-sywit-600 flex items-center justify-center mb-2.5">
                    <Folder className="w-4.5 h-4.5 fill-sywit-600/20" />
                  </div>
                  <p className="text-[12.5px] font-semibold text-slate-900 line-clamp-1">
                    {folder.name}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {formatFileSize(folder.size_kb)} · {folder.count} Berkas
                  </p>
                  <span className={`inline-block mt-2 px-2 py-0.5 rounded-md text-[10px] font-semibold ${getDeptBadge(folder.department)}`}>
                    {folder.department}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Recent 5 Files Table */}
          <div>
            <h3 className="text-[13px] font-semibold text-slate-800 mb-2.5">
              Berkas Terbaru yang Diunggah
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11.5px] font-semibold text-slate-400">
                    <th className="py-2 pr-3">Nama Berkas</th>
                    <th className="py-2 px-3">Departemen</th>
                    <th className="py-2 px-3">Tanggal</th>
                    <th className="py-2 px-3">Ukuran</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 pl-3 text-right">Unduh</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80">
                  {(data?.recent_files || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-xs text-slate-400">
                        Belum ada berkas untuk filter departemen ini.
                      </td>
                    </tr>
                  ) : (
                    (data?.recent_files || []).map((file) => (
                      <tr key={file.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2.5 min-w-[200px]">
                            <FileIcon filename={file.original_name} mimeType={file.mime_type} size="sm" />
                            <span className="text-[13px] font-medium text-slate-800 truncate max-w-[260px]">
                              {file.original_name}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-[12.5px] text-slate-600">{file.department}</td>
                        <td className="py-2.5 px-3 text-[12.5px] text-slate-500 whitespace-nowrap">
                          {formatDateID(file.created_at)}
                        </td>
                        <td className="py-2.5 px-3 text-[12.5px] text-slate-600 whitespace-nowrap">
                          {formatFileSize(file.file_size_kb)}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              file.status === 'Terverifikasi'
                                ? 'bg-sky-50 text-sky-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {file.status}
                          </span>
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <a
                            href={`/api/files/${file.id}/download`}
                            className="inline-flex w-8 h-8 rounded-lg hover:bg-slate-100 items-center justify-center text-slate-500 hover:text-sywit-600 transition-colors"
                            title="Unduh berkas"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Quick Upload Widget */}
        <form onSubmit={handleQuickUpload} className="xl:col-span-4 sywit-card p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-[16px] font-bold text-slate-900">Unggah Cepat</h2>
            <p className="text-[12.5px] text-slate-500 mt-0.5">
              Unggah berkas kerja untuk dibagikan ke tim atau departemen
            </p>

            {/* Dropzone */}
            <div
              onDragEnter={(e) => {
                e.preventDefault()
                setDragActive(true)
              }}
              onDragOver={(e) => {
                e.preventDefault()
                setDragActive(true)
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`mt-4 rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
                dragActive
                  ? 'border-sywit-600 bg-sywit-50/70'
                  : 'border-[#CFDCEF] bg-[#F8FAFE]'
              }`}
            >
              <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200/80 shadow-sm text-slate-400 flex items-center justify-center mx-auto mb-3">
                <UploadCloud className="w-5 h-5" />
              </div>
              {selectedFile ? (
                <div className="mb-3">
                  <p className="text-xs font-semibold text-sywit-700 truncate px-2">
                    {selectedFile.name}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {formatFileSize(Math.ceil(selectedFile.size / 1024))}
                  </p>
                </div>
              ) : (
                <p className="text-[12.5px] font-medium text-slate-600 mb-3">
                  Seret &amp; lepas berkas di sini atau
                </p>
              )}

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    setSelectedFile(e.target.files[0])
                    setUploadMsg(null)
                  }
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-5 py-2 rounded-xl bg-sywit-600 hover:bg-sywit-700 text-white text-xs font-semibold shadow-blueBtn transition-colors"
              >
                Pilih Berkas
              </button>
              <p className="text-[11px] text-slate-400 mt-3">
                Maksimal 10MB (mode secure) · PDF, XLSX, CSV, PNG, JPG, DOCX
              </p>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  Departemen Penerima
                </label>
                <select
                  value={uploadDept}
                  onChange={(e) => setUploadDept(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-[13px] bg-white focus:outline-none focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600"
                >
                  {UPLOAD_DEPTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-2">
                  Akses Berkas
                </label>
                <div className="flex flex-wrap items-center gap-3 text-[12px] text-slate-700">
                  {[
                    { value: 'semua_karyawan', label: 'Semua Karyawan' },
                    { value: 'hanya_departemen', label: 'Hanya Departemen' },
                    { value: 'terbatas_manajemen', label: 'Terbatas (Manajemen)' },
                  ].map((opt) => (
                    <label key={opt.value} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="accessLevel"
                        value={opt.value}
                        checked={accessLevel === opt.value}
                        onChange={() => setAccessLevel(opt.value)}
                        className="text-sywit-600 focus:ring-sywit-600"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {uploadMsg && (
              <div
                className={`mt-3 p-2.5 rounded-xl text-xs font-medium flex items-center gap-2 ${
                  uploadMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {uploadMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{uploadMsg.text}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="w-full mt-5 py-3 rounded-xl bg-sywit-600 hover:bg-sywit-700 disabled:opacity-60 text-white text-[13px] font-semibold shadow-blueBtn transition-colors"
          >
            {uploading ? 'Mengunggah...' : 'Bagikan Berkas ke Workspace'}
          </button>
        </form>
      </div>

      {/* Row 3: Live Activity Feed (left) + Quick Directory (right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 sywit-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[16px] font-bold text-slate-900">
              Aktivitas Kolaborasi &amp; Data Live
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('files')}
              className="px-3 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Lihat Semua
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {(data?.activities || []).slice(0, 5).map((act) => (
              <div key={act.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={act.user_name} size="sm" />
                  <p className="text-[13px] text-slate-700 truncate">
                    <span className="font-semibold text-slate-900">{act.user_name}</span>{' '}
                    {act.action_text}
                  </p>
                </div>
                <span className="text-[11.5px] text-slate-400 whitespace-nowrap shrink-0">
                  {formatRelativeTime(act.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 sywit-card p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-[16px] font-bold text-slate-900 whitespace-nowrap">
              Direktori &amp; Kontak Cepat
            </h2>
            <div className="relative w-44">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                placeholder="Cari rekan kerja..."
                className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-[#F4F7FC] border border-[#E5ECF6] text-xs focus:outline-none focus:bg-white focus:border-sywit-600"
              />
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {filteredContacts.slice(0, 5).map((member) => (
              <button
                key={member.id}
                type="button"
                onClick={() => (onOpenContact ? onOpenContact(member.id) : onNavigate('directory'))}
                className="w-full text-left py-2.5 px-1.5 -mx-1.5 rounded-xl hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={member.full_name} size="sm" showStatus isOnline={member.is_online} />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-slate-900 truncate">
                      {member.full_name}{' '}
                      <span className="font-normal text-slate-500">
                        · {member.job_title}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400">{member.department}</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold shrink-0 ${
                    member.is_online ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      member.is_online ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                  />
                  {member.is_online ? 'Online' : 'Offline'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
