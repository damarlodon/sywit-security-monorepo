import React from 'react'

export default function SywitLogo({ size = 38, variant = 'light', className = '' }) {
  const wrapperClass =
    variant === 'glass'
      ? 'bg-white/95 border border-white/40 shadow-lg'
      : variant === 'soft'
      ? 'bg-[#EEF4FC] border border-[#DCE7F7] shadow-sm'
      : 'bg-white border border-slate-200/80 shadow-sm'

  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-xl flex items-center justify-center shrink-0 overflow-hidden ${wrapperClass} ${className}`}
    >
      <img
        src="/sywit-icon.png"
        alt="Sywit"
        style={{ width: Math.round(size * 0.72), height: Math.round(size * 0.72) }}
        className="object-contain select-none"
      />
    </div>
  )
}
