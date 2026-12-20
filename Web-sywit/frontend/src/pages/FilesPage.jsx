import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Folder,
  Search,
  Download,
  Eye,
  Trash2,
  Star,
  Link2,
  UploadCloud,
} from 'lucide-react'
import { Doughnut } from 'react-chartjs-2'
import { Chart as ChartJS, ArcElement, Tooltip } from 'chart.js'
import { apiRequest } from '../api'
import FileIcon from '../components/FileIcon'
import Avatar from '../components/Avatar'
import PreviewModal from '../components/PreviewModal'
import {
  formatDateID,
  formatFileSize,
  formatRelativeTime,
  getAccessBadge,
  getDeptBadge,
} from '../utils/format'

ChartJS.register(ArcElement, Tooltip)

const RING_COLORS = ['#2563EB', '#0EA5E9', '#60A5FA', '#94A3B8', '#10B981']

export default function FilesPage({ user, departmentFilter, onDepartmentChange, onDataChanged }) {
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [access, setAccess] = useState('Semua')
  const [fileType, setFileType] = useState('Semua')
  const [sort, setSort] = useState('newest')
  const [previewFile, setPreviewFile] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const uploadInputRef = useRef(null)

  const isAdmin = user?.role === 'administrator'
  const effectiveDept = isAdmin ? departmentFilter || 'Semua' : 'Semua'

  const loadFiles = useCallback(async () => {
    const params = new URLSearchParams({
      tab,
      department: effectiveDept || 'Semua',
      access_level: access,
      file_type: fileType,
      sort,
    })
    if (search.trim()) params.set('search', search.trim())
    const res = await apiRequest(`/api/files?${params.toString()}`)
    setData(res)
  }, [tab, effectiveDept, access, fileType, sort, search])

  useEffect(() => {
    loadFiles().catch(() => {})
  }, [loadFiles])

  const handleUploadFromPage = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFeedback(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('department', user?.department || 'Keuangan')
      formData.append('access_level', 'semua_karyawan')
      await apiRequest('/api/files/upload', { method: 'POST', body: formData })
      setFeedback({ type: 'success', text: `Berkas "${file.name}" berhasil diunggah.` })
      await loadFiles()
      if (onDataChanged) onDataChanged()
    } catch (err) {
      setFeedback({ type: 'error', text: err.message })
    } finally {
      if (uploadInputRef.current) uploadInputRef.current.value = ''
    }
  }

  const handleDelete = async (file) => {
    if (!window.confirm(`Hapus berkas "${file.original_name}" secara permanen?`)) return
    setFeedback(null)
    try {
      await apiRequest(`/api/files/${file.id}`, { method: 'DELETE' })
      setFeedback({ type: 'success', text: `"${file.original_name}" berhasil dihapus.` })
      await loadFiles()
      if (onDataChanged) onDataChanged()
    } catch (err) {
      setFeedback({ type: 'error', text: err.message })
    }
  }

  const handleToggleFavorite = async (file) => {
    await apiRequest(`/api/files/${file.id}/favorite`, { method: 'PATCH' })
    await loadFiles()
  }

  const breakdown = data?.storage_breakdown || []
  const ringData = {
    labels: breakdown.map((b) => b.department),
    datasets: [
      {
        data: breakdown.length ? breakdown.map((b) => b.size_kb) : [1],
        backgroundColor: breakdown.length ? RING_COLORS : ['#E2E8F0'],
        borderWidth: 0,
        cutout: '74%',
      },
    ],
  }

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-slate-900">
            Manajemen &amp; Berbagi Berkas
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola, pratinjau PDF/Foto, unduh, dan atur hak akses dokumen kerja lintas departemen.
          </p>
        </div>
        <div>
          <input
            ref={uploadInputRef}
            type="file"
            className="hidden"
            onChange={handleUploadFromPage}
          />
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sywit-600 hover:bg-sywit-700 text-white text-xs font-semibold shadow-blueBtn transition-colors"
          >
            <UploadCloud className="w-4 h-4" />
            Unggah ke Repositori
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl text-xs font-medium border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Main Repository Column */}
        <div className="xl:col-span-9 space-y-5 min-w-0">
          {/* Quick Access Folders */}
          <div className="sywit-card p-5">
            <h2 className="text-[15px] font-bold text-slate-900 mb-3.5">
              Folder Bersama (Quick Access)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {(data?.folders || []).map((folder) => {
                const isSelected = effectiveDept === folder.department
                return (
                  <button
                    key={folder.name}
                    type="button"
                    onClick={() => isAdmin && onDepartmentChange && onDepartmentChange(folder.department)}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      isSelected
                        ? 'bg-blue-50/70 border-sywit-500 ring-1 ring-sywit-500/30'
                        : 'bg-[#F8FAFE] border-[#E5ECF6] hover:border-sywit-200 hover:bg-blue-50/40'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-blue-100/80 text-sywit-600 flex items-center justify-center mb-3">
                      <Folder className="w-5 h-5 fill-sywit-600/20" />
                    </div>
                    <p className="text-[13px] font-semibold text-slate-900 line-clamp-1">
                      {folder.name}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {formatFileSize(folder.size_kb)} · {folder.count} Berkas
                    </p>
                    <div className="flex items-center justify-between mt-3">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${getDeptBadge(folder.department)}`}>
                        {folder.department}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-400 mt-2">{folder.meta}</p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tabs + Filters + Table */}
          <div className="sywit-card p-5">
            <div className="flex items-center gap-6 border-b border-slate-100 mb-4 overflow-x-auto">
              {[
                { id: 'all', label: `Semua Berkas (${data?.counts?.all ?? 0})` },
                { id: 'mine', label: `Milik Saya (${data?.counts?.mine ?? 0})` },
                { id: 'shared', label: `Dibagikan ke Saya (${data?.counts?.shared ?? 0})` },
                { id: 'favorites', label: `Favorit (${data?.counts?.favorites ?? 0})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`pb-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
                    tab === t.id
                      ? 'text-sywit-600 border-sywit-600'
                      : 'text-slate-500 border-transparent hover:text-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Saring berkas..."
                  className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#F4F7FC] border border-[#E5ECF6] text-xs focus:outline-none focus:bg-white focus:border-sywit-600"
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
                value={fileType}
                onChange={(e) => setFileType(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[#E5ECF6] bg-white text-xs font-medium text-slate-700"
              >
                <option value="Semua">Tipe: Semua</option>
                <option value="pdf">PDF</option>
                <option value="image">Foto (JPG/PNG)</option>
                <option value="document">Dokumen / CSV</option>
              </select>

              <select
                value={access}
                onChange={(e) => setAccess(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[#E5ECF6] bg-white text-xs font-medium text-slate-700"
              >
                <option value="Semua">Hak Akses: Semua</option>
                <option value="semua_karyawan">Semua Karyawan</option>
                <option value="hanya_departemen">Hanya Departemen</option>
                <option value="terbatas_manajemen">Terbatas (Manajemen)</option>
              </select>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[#E5ECF6] bg-white text-xs font-medium text-slate-700"
              >
                <option value="newest">Terakhir Diunggah</option>
                <option value="name">Nama A-Z</option>
                <option value="size">Ukuran Terbesar</option>
                <option value="oldest">Terlama</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11.5px] font-semibold text-slate-400">
                    <th className="py-2.5 pr-3">Nama Berkas</th>
                    <th className="py-2.5 px-3">Departemen</th>
                    <th className="py-2.5 px-3">Pengunggah</th>
                    <th className="py-2.5 px-3">Ukuran</th>
                    <th className="py-2.5 px-3">Hak Akses</th>
                    <th className="py-2.5 px-3">Tanggal</th>
                    <th className="py-2.5 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80">
                  {(data?.files || []).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-xs text-slate-400">
                        Tidak ada berkas yang cocok dengan filter saat ini.
                      </td>
                    </tr>
                  ) : (
                    (data?.files || []).map((f) => {
                      const badge = getAccessBadge(f.access_level)
                      const canDelete = isAdmin || f.uploaded_by === user?.id
                      return (
                        <tr key={f.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5 min-w-[200px]">
                              <FileIcon filename={f.original_name} mimeType={f.mime_type} />
                              <button
                                type="button"
                                onClick={() => setPreviewFile(f)}
                                className="text-[13px] font-medium text-slate-800 hover:text-sywit-600 truncate max-w-[240px] text-left"
                              >
                                {f.original_name}
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-[12.5px] text-slate-600">{f.department}</td>
                          <td className="py-3 px-3 text-[12.5px] text-slate-600 whitespace-nowrap">
                            {f.uploaded_by_name}
                          </td>
                          <td className="py-3 px-3 text-[12.5px] text-slate-600 whitespace-nowrap">
                            {formatFileSize(f.file_size_kb)}
                          </td>
                          <td className="py-3 px-3">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${badge.className}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-[12.5px] text-slate-500 whitespace-nowrap">
                            {formatDateID(f.created_at)}
                          </td>
                          <td className="py-3 pl-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleToggleFavorite(f)}
                                className={`w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center ${
                                  f.is_favorite ? 'text-amber-500' : 'text-slate-400'
                                }`}
                                title="Favorit"
                              >
                                <Star className={`w-3.5 h-3.5 ${f.is_favorite ? 'fill-amber-400' : ''}`} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreviewFile(f)}
                                className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-sywit-600"
                                title="Pratinjau"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={`/api/files/${f.id}/download`}
                                className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-sywit-600"
                                title="Unduh"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(f)}
                                  className="w-7 h-7 rounded-lg hover:bg-rose-50 flex items-center justify-center text-slate-400 hover:text-rose-600"
                                  title="Hapus"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Menampilkan {data?.files?.length || 0} berkas</span>
              <span className="text-[11px] text-slate-400">
                Total kapasitas terpakai: {formatFileSize(data?.total_size_kb || 0)}
              </span>
            </div>
          </div>
        </div>

        {/* Right Summary Column */}
        <div className="xl:col-span-3 space-y-5">
          <div className="sywit-card p-5">
            <h3 className="text-[15px] font-bold text-slate-900 mb-3">Ringkasan &amp; Detail</h3>
            <p className="text-xs font-semibold text-slate-600 mb-3">Penyimpanan Berbagi</p>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-20 h-20 shrink-0 relative">
                <Doughnut
                  data={ringData}
                  options={{ plugins: { legend: { display: false } }, responsive: true, maintainAspectRatio: true }}
                />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">
                  {Math.min(100, Math.max(8, Math.round(((data?.total_size_kb || 0) / (1024 * 1024 * 2)) * 100) + 12))}%
                </div>
                <div className="text-[11px] text-slate-500">
                  {formatFileSize(data?.total_size_kb || 0)} dari 2.0 GB
                </div>
              </div>
            </div>
            <div className="space-y-2">
              {breakdown.map((b, idx) => (
                <div key={b.department} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: RING_COLORS[idx % RING_COLORS.length] }}
                    />
                    {b.department}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {formatFileSize(b.size_kb)} <span className="text-slate-400 font-normal">{b.percent}%</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="sywit-card p-5">
            <h3 className="text-[14px] font-bold text-slate-900 mb-3">Aktivitas Berkas Terakhir</h3>
            <div className="space-y-3">
              {(data?.activities || []).slice(0, 4).map((a) => (
                <div key={a.id} className="flex items-start gap-2.5">
                  <Avatar name={a.user_name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] text-slate-700 leading-snug">
                      <span className="font-semibold text-slate-900">{a.user_name}</span>{' '}
                      {a.action_text}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {formatRelativeTime(a.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="sywit-card p-5">
            <h3 className="text-[14px] font-bold text-slate-900 mb-3">Tautan Berbagi Aktif</h3>
            <div className="space-y-2.5">
              {(data?.active_links || []).map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">{l.original_name}</p>
                    <p className="text-[10.5px] text-slate-400">{l.download_count} Unduhan</p>
                  </div>
                  <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <PreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  )
}
