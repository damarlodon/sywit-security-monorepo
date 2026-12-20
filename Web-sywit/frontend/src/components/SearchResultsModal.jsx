import React from 'react'
import { X, FileText, Users, BarChart3, AlertTriangle, ShieldCheck } from 'lucide-react'
import FileIcon from './FileIcon'
import { formatFileSize, formatIDR, getAccessBadge } from '../utils/format'

export default function SearchResultsModal({ open, onClose, result, loading }) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-slate-900/35 backdrop-blur-[2px]">
      <div className="w-full max-w-3xl bg-white border border-[#E5ECF6] rounded-2xl shadow-2xl overflow-hidden max-h-[82vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Hasil Pencarian Global
            </h2>
            {result && (
              <p className="text-xs text-slate-500 mt-0.5">
                Kata kunci: <span className="font-semibold text-slate-700">"{result.query}"</span>
                {' · '}Departemen: <span className="font-medium text-slate-700">{result.department}</span>
                {' · '}{result.counts?.total || 0} temuan
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {result?.security_mode && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                  result.security_mode === 'secure'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {result.security_mode === 'secure' ? (
                  <ShieldCheck className="w-3 h-3" />
                ) : (
                  <AlertTriangle className="w-3 h-3" />
                )}
                {result.security_mode === 'secure' ? 'Parameterized' : 'Raw SQL Mode'}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto sywit-scrollbar space-y-5">
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-400">Mencari di berkas, karyawan, dan laporan...</div>
          ) : !result ? null : (
            <>
              {result.sql_error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono break-all">
                  <div className="font-sans font-semibold mb-1 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    SQL Error (SECURITY_MODE=vulnerable):
                  </div>
                  {result.sql_error}
                </div>
              )}

              {result.query_preview && (
                <div className="p-3 rounded-xl bg-slate-900 text-sky-200 text-[11px] font-mono break-all">
                  <span className="text-slate-400 select-none">SQL&gt; </span>
                  {result.query_preview}
                </div>
              )}

              {/* Files */}
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2.5">
                  <FileText className="w-3.5 h-3.5 text-sywit-600" />
                  Berkas ({result.files?.length || 0})
                </h3>
                {result.files?.length ? (
                  <div className="border border-slate-100 rounded-xl divide-y divide-slate-100">
                    {result.files.map((f, idx) => {
                      const badge = getAccessBadge(f.access_level)
                      return (
                        <div key={`${f.id}-${idx}`} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileIcon filename={String(f.original_name || '')} size="sm" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-800 truncate">{String(f.original_name ?? '')}</p>
                              <p className="text-xs text-slate-500">{String(f.department ?? '')} · {formatFileSize(f.file_size_kb)}</p>
                            </div>
                          </div>
                          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 ${badge.className}`}>
                            {badge.label}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Tidak ada berkas yang cocok.</p>
                )}
              </section>

              {/* Users */}
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2.5">
                  <Users className="w-3.5 h-3.5 text-sywit-600" />
                  Karyawan ({result.users?.length || 0})
                </h3>
                {result.users?.length ? (
                  <div className="border border-slate-100 rounded-xl divide-y divide-slate-100">
                    {result.users.map((u, idx) => (
                      <div key={`${u.id}-${idx}`} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">{String(u.full_name ?? '')}</p>
                          <p className="text-xs text-slate-500 truncate">{String(u.email ?? '')}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-medium text-slate-700">{String(u.department ?? '')}</p>
                          <p className="text-[11px] text-slate-400 capitalize">{String(u.role ?? '')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Tidak ada karyawan yang cocok.</p>
                )}
              </section>

              {/* Reports */}
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2.5">
                  <BarChart3 className="w-3.5 h-3.5 text-sywit-600" />
                  Rekam Penjualan / Laporan ({result.reports?.length || 0})
                </h3>
                {result.reports?.length ? (
                  <div className="border border-slate-100 rounded-xl divide-y divide-slate-100">
                    {result.reports.map((r, idx) => (
                      <div key={`${r.id}-${idx}`} className="px-3.5 py-2 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          {r.month} · {r.department} · {r.category}
                        </span>
                        <span className="font-semibold text-sywit-600">{formatIDR(r.revenue_idr)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Tidak ada data penjualan yang cocok.</p>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
