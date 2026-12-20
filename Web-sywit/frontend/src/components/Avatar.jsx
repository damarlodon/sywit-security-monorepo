import React from 'react'
import { getInitials } from '../utils/format'

const AVATAR_TONES = [
  'bg-blue-100 text-blue-700',
  'bg-rose-100 text-rose-700',
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
  'bg-emerald-100 text-emerald-700',
  'bg-indigo-100 text-indigo-700',
]

function pickTone(name = '') {
  let sum = 0
  for (let i = 0; i < name.length; i += 1) {
    sum += name.charCodeAt(i)
  }
  return AVATAR_TONES[sum % AVATAR_TONES.length]
}

export default function Avatar({ name, size = 'md', showStatus = false, isOnline = false }) {
  const dims = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-9 h-9 text-xs',
    lg: 'w-11 h-11 text-sm',
    xl: 'w-14 h-14 text-base',
  }[size]

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${dims} ${pickTone(name)} rounded-full flex items-center justify-center font-bold border border-white shadow-sm select-none`}
      >
        {getInitials(name)}
      </div>
      {showStatus && (
        <span
          className={`absolute bottom-0 right-0 block w-2.5 h-2.5 rounded-full ring-2 ring-white ${
            isOnline ? 'bg-emerald-500' : 'bg-slate-300'
          }`}
        />
      )}
    </div>
  )
}
