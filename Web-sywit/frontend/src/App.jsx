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
import SettingsPage from './pages/SettingsPage'

export default function App() {
  const [user, setUser] = useState(null)
  const [securityMode, setSecurityMode] = useState('vulnerable')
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

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' })
    } finally {
      setUser(null)
      setActivePage('dashboard')
      setDepartmentFilter('Semua')
      setSelectedContactId(null)
    }
  }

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
      <LoginPage
        securityMode={securityMode}
        onLoginSuccess={(loggedInUser, mode) => {
          setUser(loggedInUser)
          if (mode) setSecurityMode(mode)
          setDepartmentFilter('Semua')
          setActivePage('dashboard')
        }}
      />
    )
  }

  return (
    <Layout
      user={user}
      activePage={activePage}
      onNavigate={setActivePage}
      departmentFilter={departmentFilter}
      onDepartmentChange={setDepartmentFilter}
      onLogout={handleLogout}
      notifRefreshKey={notifRefreshKey}
    >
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
