export function formatIDR(amount) {
  const num = Number(amount || 0)
  return 'Rp ' + num.toLocaleString('id-ID')
}

export function formatFileSize(kb) {
  const val = Number(kb || 0)
  if (val >= 1024 * 1024) return `${(val / (1024 * 1024)).toFixed(1)} GB`
  if (val >= 1024) return `${(val / 1024).toFixed(1)} MB`
  return `${val} KB`
}

export function formatDateID(iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatRelativeTime(iso) {
  if (!iso) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (diffSec < 60) return 'Baru saja'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} menit lalu`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr} jam lalu`
  const diffDay = Math.floor(diffHr / 24)
  return `${diffDay} hari lalu`
}

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'SW'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export function getAccessBadge(level) {
  switch (level) {
    case 'semua_karyawan':
      return {
        label: 'Semua Karyawan',
        className: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70',
      }
    case 'hanya_departemen':
      return {
        label: 'Hanya Departemen',
        className: 'bg-amber-50 text-amber-700 border border-amber-200/70',
      }
    case 'terbatas_manajemen':
      return {
        label: 'Terbatas (Manajemen)',
        className: 'bg-rose-50 text-rose-700 border border-rose-200/70',
      }
    default:
      return {
        label: 'Standar',
        className: 'bg-slate-100 text-slate-600',
      }
  }
}

export function getDeptBadge(dept) {
  const map = {
    Keuangan: 'bg-blue-50 text-blue-700 border border-blue-200/70',
    SDM: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70',
    Operasional: 'bg-amber-50 text-amber-700 border border-amber-200/70',
    'R&D': 'bg-sky-50 text-sky-700 border border-sky-200/70',
  }
  return map[dept] || 'bg-slate-100 text-slate-600 border border-slate-200/70'
}
