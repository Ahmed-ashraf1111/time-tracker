import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { Loader } from './components/Loader'
import { LoginPage } from './pages/LoginPage'

function Home() {
  const { profile, logout } = useAuth()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4">
      <p>Signed in as {profile?.name} ({profile?.role})</p>
      <button className="rounded-md border border-border px-4 py-2" onClick={logout}>
        Sign out
      </button>
    </div>
  )
}

function AppRoutes() {
  const { profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader size={56} />
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={profile ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/" element={profile ? <Home /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}