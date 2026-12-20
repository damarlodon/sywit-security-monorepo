import React, { useState } from 'react'
import {
  LayoutGrid,
  Share2,
  Users,
  TrendingUp,
  MessageSquare,
  Settings,
  ShieldCheck,
  Search,
  ChevronDown,
  Building2,
  Menu,
  X,
} from 'lucide-react'
import SywitLogo from './SywitLogo'
import Avatar from './Avatar'
import NotificationBell from './NotificationBell'
import SearchResultsModal from './SearchResultsModal'
import { apiRequest } from '../api'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'files', label: 'Manajemen Berkas', icon: Share2 },
  { id: 'directory', label: 'Direktori Karyawan', icon: Users },
  { id: 'reports', label: 'Laporan Penjualan', icon: TrendingUp },
  { id: 'collaboration', label: 'Kolaborasi Tim', icon: MessageSquare },
  { id: 'audit', label: 'Audit Log', icon: ShieldCheck, adminOnly: true },
  { id: 'settings', label: 'Pengaturan Akun', icon: Settings },
]

const DEPARTMENTS = ['Semua', 'Keuangan', 'SDM', 'Operasional', 'R&D']

export default function Layout({
  user,
  activePage,
  onNavigate,
  departmentFilter,
  onDepartmentChange,
  onLogout,
  notifRefreshKey,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchResult, setSearchResult] = useState(null)

  const handleSearchSubmit = async (e) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setSearchOpen(true)
    setSearchLoading(true)
    try {
      const params = new URLSearchParams({
        q: searchQuery,
        department: departmentFilter,
      })
      const data = await apiRequest(`/api/search?${params.toString()}`)
      setSearchResult(data)
    } catch (err) {
      setSearchResult({
        query: searchQuery,
        department: departmentFilter,
        counts: { total: 0 },
        files: [],
        users: [],
        reports: [],
        sql_error: err.message,
      })
    } finally {
      setSearchLoading(false)
    }
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E5ECF6] w-[252px] px-4 py-5 select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between px-2 mb-7">
        <div className="flex items-center gap-3">
          <SywitLogo size={38} />
          <div>
            <div className="text-[18px] font-bold tracking-tight text-slate-900 leading-tight">
              Sywit
            </div>
            <div className="text-[11px] font-medium text-slate-400 leading-tight mt-0.5">
              Portal Keuangan &amp; Data Internal
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1.5">
        {NAV_ITEMS.filter((item) => !item.adminOnly || user?.role === 'administrator').map((item) => {
          const Icon = item.icon
          const isActive = activePage === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id)
                setSidebarOpen(false)
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all ${
                isActive
                  ? 'bg-sywit-600 text-white shadow-blueBtn'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-[18px] h-[18px] ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Bottom Profile Card + Log Out (Single profile location per PRD) */}
      <div className="pt-4 mt-4 border-t border-slate-100 space-y-3">
        <div className="flex items-start gap-2.5 px-1.5">
          <Avatar name={user?.full_name || 'Damar N.'} size="md" showStatus isOnline />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-slate-900 truncate">
              {user?.full_name} · {user?.role === 'administrator' ? 'Administrator' : 'Karyawan'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
            <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-semibold text-slate-600">
              {user?.role === 'administrator' ? 'Sesi Administrator' : 'Sesi Karyawan'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full py-2.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-[13px] font-semibold text-slate-700 transition-colors"
        >
          Log Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[#F4F7FC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block sticky top-0 h-screen shrink-0">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/35" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Topbar — strictly 3 elements per PRD Section 2 */}
        <header className="sticky top-0 z-30 h-[68px] bg-white/95 backdrop-blur border-b border-[#E5ECF6] px-4 lg:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0 max-w-2xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-10 h-10 rounded-xl border border-[#E5ECF6] flex items-center justify-center text-slate-600 shrink-0"
              aria-label="Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* 1. Global Search Bar */}
            <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari file, laporan, data, atau rekan kerja..."
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#F4F7FC] border border-[#E5ECF6] text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sywit-600/20 focus:border-sywit-600 transition-all"
              />
            </form>

            {/* 2. Dropdown Filter Departemen (Admin bisa pilih semua; Karyawan hanya lihat departemen sendiri + kolaborasi umum) */}
            {user?.role === 'administrator' ? (
              <div className="relative hidden sm:flex items-center shrink-0">
                <Building2 className="w-4 h-4 text-slate-500 absolute left-3 pointer-events-none" />
                <select
                  value={departmentFilter}
                  onChange={(e) => onDepartmentChange(e.target.value)}
                  className="appearance-none h-10 pl-9 pr-8 rounded-xl bg-white border border-[#E5ECF6] text-[13px] font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sywit-600/20 cursor-pointer"
                  aria-label="Filter Departemen"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      Departemen: {dept}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2 h-10 px-3.5 rounded-xl bg-blue-50/70 border border-blue-200/70 text-[12.5px] font-semibold text-sywit-700 shrink-0">
                <Building2 className="w-4 h-4" />
                <span>Divisi: {user?.department}</span>
              </div>
            )}
          </div>

          {/* 3. Functional Notification Bell */}
          <NotificationBell refreshKey={notifRefreshKey} />
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      <SearchResultsModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        result={searchResult}
        loading={searchLoading}
      />
    </div>
  )
}
