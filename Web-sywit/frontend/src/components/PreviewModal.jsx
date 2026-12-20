import React from 'react'
import { X, Download, FileText, ShieldCheck, Copy } from 'lucide-react'
import { formatFileSize, getAccessBadge } from '../utils/format'

export default function PreviewModal({ file, onClose }) {
  if (!file) return null

  const ext = file.original_name?.split('.').pop()?.toLowerCase() || ''
  const isImage = file.mime_type?.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp'].includes(ext)
  const isPdf = file.mime_type?.includes('pdf') || ext === 'pdf'
  const previewUrl = `/api/files/${file.id}/preview`
  const downloadUrl = `/api/files/${file.id}/download`
  const badge = getAccessBadge(file.access_level)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-[#E5ECF6] overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 truncate">{file.original_name}</h3>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
              <span>{file.department}</span>
              <span>·</span>
              <span>{formatFileSize(file.file_size_kb)}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${badge.className}`}>
                {badge.label}
              </span>
              {file.sha256_hash && (
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(file.sha256_hash)}
                  title={`Salin checksum penuh: ${file.sha256_hash}`}
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 font-mono text-[10px] font-semibold hover:bg-emerald-100"
                >
                  <ShieldCheck className="w-3 h-3" />
                  SHA-256: {file.sha256_hash.slice(0, 10)}…
                  <Copy className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={downloadUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sywit-600 hover:bg-sywit-700 text-white text-xs font-semibold transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh
            </a>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-100/80 overflow-auto flex items-center justify-center p-4 min-h-[420px]">
          {isImage ? (
            <img
              src={previewUrl}
              alt={file.original_name}
              className="max-w-full max-h-[70vh] rounded-xl shadow-md object-contain bg-white"
            />
          ) : isPdf ? (
            <iframe
              src={previewUrl}
              title={file.original_name}
              className="w-full h-[68vh] rounded-xl border border-slate-200 bg-white"
            />
          ) : (
            <div className="text-center p-10 bg-white rounded-2xl border border-slate-200 max-w-md">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-sywit-600 flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                Pratinjau langsung tidak tersedia untuk format .{ext || 'file'}
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Silakan unduh berkas untuk membukanya dengan aplikasi spreadsheet atau dokumen Anda.
              </p>
              <a
                href={downloadUrl}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sywit-600 hover:bg-sywit-700 text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh {file.original_name}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
