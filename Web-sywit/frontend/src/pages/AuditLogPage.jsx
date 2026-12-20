import React, { useCallback, useEffect, useState } from 'react'
import {
  ShieldAlert,
  ShieldCheck,
  Download,
  RefreshCw,
  Search,
  Activity,
  Ban,
  AlertTriangle,
  Clock,
} from 'lucide-react'
import { apiRequest } from '../api'

function formatTimestamp(iso) {
  if (!iso) return '-'
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  } catch {
    return iso
  }
}

export default function AuditLogPage() {
  const [data, setData] = useState(null)
  const [search, setSearch] = useState('')
  const [eventType, setEventType] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [severity, setSeverity] = useState('ALL')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadLogs = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        event_type: eventType,
        status: statusFilter,
        severity,
        limit: '200',
      })
      if (search.trim()) params.set('search', search.trim())
      const res = await apiRequest(`/api/admin/audit-logs?${params.toString()}`)
      setData(res)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [eventType, statusFilter, severity, search])

  useEffect(() => {
    loadLogs()
  }, [loadLogs])

  const exportUrl = (() => {
    const params = new URLSearchParams({
      event_type: eventType,
      status: statusFilter,
      severity,
    })
    if (search.trim()) params.set('search', search.trim())
    return `/api/admin/audit-logs/export?${params.toString()}`
  })()

  const stats = data?.stats || {}

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sywit-600 bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 rounded-full mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            ISO/IEC 27001:2022 · Kontrol A.8.15 (Logging &amp; Monitoring)
          </div>
          <h1 className="text-[24px] font-bold tracking-tight text-slate-900">
            Audit Log Keamanan
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Jejak audit login, brute-force, MFA, reset akun, validasi magic bytes, dan integritas berkas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
          <a
            href={exportUrl}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sywit-600 hover:bg-sywit-700 text-white text-xs font-semibold shadow-blueBtn"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor CSV
          </a>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="sywit-card p-5">
          <div className="flex items-start justify-between">
            <span className="text-[13px] font-medium text-slate-500">Total Kejadian</span>
            <Activity className="w-5 h-5 text-slate-400" />
          </div>
          <div className="mt-2 text-[26px] font-bold text-slate-900">{stats.total_events ?? 0}</div>
          <p className="text-xs text-slate-400 mt-1">Tercatat permanen di DB</p>
        </div>

        <div className="sywit-card p-5">
          <div className="flex items-start justify-between">
            <span className="text-[13px] font-medium text-slate-500">Diblokir (403/429)</span>
            <Ban className="w-5 h-5 text-rose-500" />
          </div>
          <div className="mt-2 text-[26px] font-bold text-rose-600">{stats.blocked_count ?? 0}</div>
          <p className="text-xs text-slate-400 mt-1">Brute-force, replay, magic bytes</p>
        </div>

        <div className="sywit-card p-5">
          <div className="flex items-start justify-between">
            <span className="text-[13px] font-medium text-slate-500">Gagal / Peringatan</span>
            <AlertTriangle className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-2 text-[26px] font-bold text-amber-600">{stats.failed_count ?? 0}</div>
          <p className="text-xs text-slate-400 mt-1">Password/OTP salah, alert hash</p>
        </div>

        <div className="sywit-card p-5">
          <div className="flex items-start justify-between">
            <span className="text-[13px] font-medium text-slate-500">24 Jam Terakhir</span>
            <Clock className="w-5 h-5 text-sywit-600" />
          </div>
          <div className="mt-2 text-[26px] font-bold text-slate-900">{stats.last_24h_count ?? 0}</div>
          <p className="text-xs text-slate-400 mt-1">Aktivitas keamanan terkini</p>
        </div>
      </div>

      {/* Filters + Table */}
      <div className="sywit-card p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari email, IP, event, atau detail..."
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#F4F7FC] border border-[#E5ECF6] text-xs focus:outline-none focus:bg-white focus:border-sywit-600"
            />
          </div>

          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="h-9 px-3 rounded-lg border border-[#E5ECF6] bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">Event: Semua</option>
            {(data?.event_types || []).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-[#E5ECF6] bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">Status: Semua</option>
            <option value="success">Success</option>
            <option value="blocked">Blocked</option>
            <option value="failed">Failed</option>
          </select>

          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="h-9 px-3 rounded-lg border border-[#E5ECF6] bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">Severity: Semua</option>
            <option value="critical">Critical</option>
            <option value="warn">Warn</option>
            <option value="info">Info</option>
          </select>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium inline-flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-3">Waktu</th>
                <th className="py-2.5 px-2.5">Severity</th>
                <th className="py-2.5 px-2.5">Event</th>
                <th className="py-2.5 px-2.5">Aktor / Email</th>
                <th className="py-2.5 px-2.5">IP</th>
                <th className="py-2.5 px-2.5">Status</th>
                <th className="py-2.5 pl-2.5">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/80 text-xs">
              {(data?.logs || []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Belum ada catatan audit keamanan yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                (data?.logs || []).map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {formatTimestamp(row.created_at)}
                    </td>
                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          row.severity === 'critical'
                            ? 'bg-rose-100 text-rose-700'
                            : row.severity === 'warn'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {row.severity}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 font-mono text-[11px] font-semibold text-slate-800 whitespace-nowrap">
                      {row.event_type}
                    </td>
                    <td className="py-2.5 px-2.5 text-slate-700 whitespace-nowrap">
                      {row.actor_email}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {row.ip_address}
                    </td>
                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                          row.status === 'blocked'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200/70'
                            : row.status === 'failed'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200/70'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-2.5 pl-2.5 text-slate-600 min-w-[240px]">
                      {row.detail}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
