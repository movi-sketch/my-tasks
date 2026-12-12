import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { AuthDialog } from './components/AuthDialog'
import { BottomNav } from './components/BottomNav'
import { BrandLogo } from './components/BrandLogo'
import { ProfileBar } from './components/ProfileBar'
import { StorageNotice } from './components/StorageNotice'
import { AuthProvider, useAuth } from './context/AuthContext'
import { TasksProvider } from './context/TasksContext'
import { ToastProvider } from './context/ToastContext'
import TaskDetailPage from './pages/TaskDetailPage'
import TaskListPage from './pages/TaskListPage'
import WeeklyNotesPage from './pages/WeeklyNotesPage'
import ResetPasswordPage from './pages/ResetPasswordPage'

function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="auth-shell">
        <BrandLogo size="lg" />
        <p className="page__subtitle">Загрузка…</p>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="auth-shell">
        <AuthDialog />
      </div>
    )
  }

  return children
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route
          path="/reset-password"
          element={
            <ToastProvider>
              <ResetPasswordPage />
              <Toaster />
            </ToastProvider>
          }
        />
        <Route
          path="/auth/confirm"
          element={
            <ToastProvider>
              <ResetPasswordPage />
              <Toaster />
            </ToastProvider>
          }
        />
        <Route
          path="*"
          element={
            <AuthGate>
              <ToastProvider>
                <TasksProvider>
                  <div className="app">
                    <ProfileBar />
                    <StorageNotice />
                    <Routes>
                      <Route path="/" element={<TaskListPage />} />
                      <Route path="/notes" element={<WeeklyNotesPage />} />
                      <Route path="/task/:id" element={<TaskDetailPage />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                    <BottomNav />
                    <Toaster />
                  </div>
                </TasksProvider>
              </ToastProvider>
            </AuthGate>
          }
        />
      </Routes>
    </AuthProvider>
  )
}
