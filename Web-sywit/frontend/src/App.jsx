import React, { useEffect, useState } from 'react'
import { apiRequest } from './api'
import Layout from './components/Layout'
import ErrorBoundary from './components/ErrorBoundary'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import FilesPage from './pages/FilesPage'
import DirectoryPage from './pages/DirectoryPage'
import ReportsPage from './pages/ReportsPage'
import CollaborationPage from './pages/CollaborationPage'
import AuditLogPage from './pages/AuditLogPage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
  const [user, setUser] = useState(null)
  const [securityMode, setSecurityMode] = useState('vulnerable')
  const [idleTimeoutMin, setIdleTimeoutMin] = useState(15)
  const [idleWarning, setIdleWarning] = useState(false)
  const [sessionNotice, setSessionNotice] = useState('')
  const [checkingSession, setCheckingSession] = useState(true)
  const [activePage, setActivePage] = useState('dashboard')
  const [departmentFilter, setDepartmentFilter] = useState('Semua')
  const [selectedContactId, setSelectedContactId] = useState(null)
  const [notifRefreshKey, setNotifRefreshKey] = useState(0)

  useEffect(() => {
    const boot = async () => {
      try {
        const health = await apiRequest('/api/health')
        if (health?.security_mode) setSecurityMode(health.security_mode)
        if (health?.idle_timeout_min) setIdleTimeoutMin(Number(health.idle_timeout_min) || 15)
      } catch {
        // ignore
      }
      try {
        const me = await apiRequest('/api/auth/me')
        setUser(me.user)
        if (me.security_mode) setSecurityMode(me.security_mode)
      } catch {
        setUser(null)
      } finally {
        setCheckingSession(false)
      }
    }
    boot()
  }, [])

  const handleLogout = async (notice = '') => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' })
    } finally {
      setUser(null)
      setIdleWarning(false)
      setSessionNotice(typeof notice === 'string' ? notice : '')
      setActivePage('dashboard')
      setDepartmentFilter('Semua')
      setSelectedContactId(null)
    }
  }

  // ISO/IEC 27001:2022 A.5.18 / A.8.5 — Automatic Idle Session Timeout
  useEffect(() => {
    if (!user || securityMode !== 'secure') return undefined
    const timeoutMs = Math.max(1, idleTimeoutMin) * 60 * 1000
    const warnMs = Math.max(10000, timeoutMs - 60 * 1000)
    let warnTimer = null
    let logoutTimer = null

    const resetTimers = () => {
      setIdleWarning(false)
      clearTimeout(warnTimer)
      clearTimeout(logoutTimer)
      warnTimer = setTimeout(() => setIdleWarning(true), warnMs)
      logoutTimer = setTimeout(() => {
        handleLogout(`Sesi berakhir otomatis karena tidak aktif selama ${idleTimeoutMin} menit.`)
      }, timeoutMs)
    }

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart']
    events.forEach((ev) => window.addEventListener(ev, resetTimers, { passive: true }))
    resetTimers()
    return () => {
      clearTimeout(warnTimer)
      clearTimeout(logoutTimer)
      events.forEach((ev) => window.removeEventListener(ev, resetTimers))
    }
  }, [user, securityMode, idleTimeoutMin])

  const triggerNotifRefresh = () => setNotifRefreshKey((k) => k + 1)

  const handleOpenContact = (userId) => {
    setSelectedContactId(userId)
    setActivePage('directory')
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FC] text-slate-500 text-sm font-medium">
        Memuat Portal Sywit...
      </div>
    )
  }

  if (!user) {
    return (
      <div className="relative">
        {sessionNotice && (
          <div className="fixed top-4 right-4 z-50 max-w-sm px-4 py-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-medium shadow-lg">
            {sessionNotice}
          </div>
        )}
        <LoginPage
          securityMode={securityMode}
          onLoginSuccess={(loggedInUser, mode) => {
            setUser(loggedInUser)
            setSessionNotice('')
            if (mode) setSecurityMode(mode)
            setDepartmentFilter('Semua')
            setActivePage('dashboard')
          }}
        />
      </div>
    )
  }

  return (
    <Layout
      user={user}
      activePage={activePage}
      onNavigate={setActivePage}
      departmentFilter={departmentFilter}
      onDepartmentChange={setDepartmentFilter}
      onLogout={() => handleLogout('')}
      notifRefreshKey={notifRefreshKey}
    >
      {idleWarning && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center justify-between gap-2">
          <span>Sesi Anda akan logout otomatis dalam &lt; 1 menit karena tidak ada aktivitas (ISO A.8.5).</span>
          <span className="font-semibold">Gerakkan mouse untuk tetap masuk.</span>
        </div>
      )}
      <ErrorBoundary resetKey={activePage}>
        {activePage === 'dashboard' && (
          <DashboardPage
            user={user}
            departmentFilter={departmentFilter}
            onDepartmentChange={setDepartmentFilter}
            onNavigate={setActivePage}
            onOpenContact={handleOpenContact}
            onDataChanged={triggerNotifRefresh}
          />
        )}
        {activePage === 'files' && (
          <FilesPage
            user={user}
            departmentFilter={departmentFilter}
            onDepartmentChange={setDepartmentFilter}
            onDataChanged={triggerNotifRefresh}
          />
        )}
        {activePage === 'directory' && (
          <DirectoryPage
            user={user}
            departmentFilter={departmentFilter}
            onDepartmentChange={setDepartmentFilter}
            initialSelectedId={selectedContactId}
            onDataChanged={triggerNotifRefresh}
          />
        )}
        {activePage === 'reports' && (
          <ReportsPage onDataChanged={triggerNotifRefresh} />
        )}
        {activePage === 'collaboration' && <CollaborationPage user={user} />}
        {activePage === 'audit' && user?.role === 'administrator' && <AuditLogPage />}
        {activePage === 'settings' && (
          <SettingsPage
            user={user}
            securityMode={securityMode}
            onDataChanged={triggerNotifRefresh}
          />
        )}
      </ErrorBoundary>
    </Layout>
  )
}
