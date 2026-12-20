import React, { useEffect, useRef, useState } from 'react'
import { Bell, CheckCheck, FileUp, UserPlus, BarChart3, ShieldAlert } from 'lucide-react'
import { apiRequest } from '../api'
import { formatRelativeTime } from '../utils/format'

function typeMeta(type) {
  switch (type) {
    case 'file_upload':
      return { icon: FileUp, color: 'bg-blue-50 text-blue-600' }
    case 'account_created':
      return { icon: UserPlus, color: 'bg-emerald-50 text-emerald-600' }
    case 'report_ready':
      return { icon: BarChart3, color: 'bg-indigo-50 text-indigo-600' }
    case 'security':
    default:
      return { icon: ShieldAlert, color: 'bg-amber-50 text-amber-600' }
  }
}

export default function NotificationBell({ refreshKey = 0 }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(false)
  const ref = useRef(null)

  const fetchNotifications = async () => {
    try {
      setLoading(true)
      const data = await apiRequest('/api/notifications')
      setItems(data.items || [])
      setUnread(data.unread_count || 0)
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
    const timer = setInterval(fetchNotifications, 30000)
    return () => clearInterval(timer)
  }, [refreshKey])

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const markAllRead = async () => {
    await apiRequest('/api/notifications/read', {
      method: 'PATCH',
      body: JSON.stringify({}),
    })
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })))
    setUnread(0)
  }

  const markOneRead = async (id) => {
    await apiRequest('/api/notifications/read', {
      method: 'PATCH',
      body: JSON.stringify({ notification_id: id }),
    })
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
    setUnread((u) => Math.max(0, u - 1))
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => {
          const next = !open
          setOpen(next)
          if (next) fetchNotifications()
        }}
        className="relative w-10 h-10 rounded-xl bg-white border border-[#E5ECF6] hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors"
        title="Notifikasi"
        aria-label="Notifikasi"
      >
        <Bell className="w-[18px] h-[18px]" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[360px] max-w-[92vw] bg-white border border-[#E5ECF6] rounded-2xl shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Notifikasi</h3>
              <p className="text-[11px] text-slate-500">{unread} belum dibaca</p>
            </div>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-medium text-sywit-600 hover:text-sywit-700 inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Tandai semua dibaca
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto sywit-scrollbar divide-y divide-slate-100">
            {loading && items.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">Memuat notifikasi...</div>
            ) : items.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">Belum ada notifikasi.</div>
            ) : (
              items.map((n) => {
                const { icon: Icon, color } = typeMeta(n.type)
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => !n.is_read && markOneRead(n.id)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50/80 transition-colors ${
                      n.is_read ? 'opacity-70' : 'bg-blue-50/30'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg ${color} flex items-center justify-center shrink-0 mt-0.5`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-800 truncate">{n.title}</p>
                        {!n.is_read && <span className="w-2 h-2 rounded-full bg-sywit-600 shrink-0" />}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{n.message}</p>
                      <p className="text-[10px] text-slate-400 mt-1">{formatRelativeTime(n.created_at)}</p>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
