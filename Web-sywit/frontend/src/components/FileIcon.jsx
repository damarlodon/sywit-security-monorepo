import React from 'react'
import { FileSpreadsheet, FileText, FileImage, File } from 'lucide-react'

export default function FileIcon({ filename = '', mimeType = '', size = 'md' }) {
  const ext = filename.split('.').pop()?.toLowerCase() || ''
  const boxClass = size === 'sm' ? 'w-7 h-7 rounded-md' : 'w-8 h-8 rounded-lg'
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'

  if (ext === 'xlsx' || ext === 'xls') {
    return (
      <div className={`${boxClass} bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0`}>
        <FileSpreadsheet className={iconClass} />
      </div>
    )
  }
  if (ext === 'csv') {
    return (
      <div className={`${boxClass} bg-emerald-600 text-white flex items-center justify-center shrink-0 font-bold text-[9px] tracking-tight`}>
        CSV
      </div>
    )
  }
  if (ext === 'pdf' || mimeType.includes('pdf')) {
    return (
      <div className={`${boxClass} bg-rose-500 text-white flex items-center justify-center shrink-0 font-bold text-[9px]`}>
        PDF
      </div>
    )
  }
  if (['jpg', 'jpeg', 'png', 'webp'].includes(ext) || mimeType.startsWith('image/')) {
    return (
      <div className={`${boxClass} bg-indigo-100 text-indigo-600 border border-indigo-200/80 flex items-center justify-center shrink-0`}>
        <FileImage className={iconClass} />
      </div>
    )
  }
  if (ext === 'docx' || ext === 'doc') {
    return (
      <div className={`${boxClass} bg-blue-600 text-white flex items-center justify-center shrink-0 font-bold text-[10px]`}>
        W
      </div>
    )
  }
  return (
    <div className={`${boxClass} bg-slate-100 text-slate-600 border border-slate-200 flex items-center justify-center shrink-0`}>
      <File className={iconClass} />
    </div>
  )
}
