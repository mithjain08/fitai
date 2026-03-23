import { useState } from 'react'
import { useAuth } from './context/AuthContext'
import AuthPage from './pages/AuthPage'
import OnboardingPage from './pages/OnboardingPage'
import HomePage from './pages/HomePage'
import DietPage from './pages/DietPage'
import WorkoutPage from './pages/WorkoutPage'
import ProgressPage from './pages/ProgressPage'

const NAV = [
  { key: 'home', label: 'Home', icon: '🏠', title: '💪 FitAI' },
  { key: 'diet', label: 'Diet', icon: '🍽', title: '🍽 Diet' },
  { key: 'workout', label: 'Workout', icon: '🏋️', title: '🏋️ Workout' },
  { key: 'progress', label: 'Progress', icon: '📸', title: '📸 Progress' },
]

function LoadingScreen() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
      <div style={{ fontSize: '56px' }}>💪</div>
      <div style={{ width: '32px', height: '32px', border: '3px solid rgba(108,99,255,0.3)', borderTopColor: '#6C63FF', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
      <p style={{ color: 'var(--text-secondary)' }}>Loading FitAI...</p>
    </div>
  )
}

export default function App() {
  const { user, profile, loading } = useAuth()
  const [page, setPage] = useState('home')

  if (loading) return <LoadingScreen />
  if (!user) return <AuthPage />
  if (!profile?.name) return <OnboardingPage />

  const active = NAV.find(n => n.key === page)

  return (
    <div className="app-layout">
      <div className="main-content">
        <div className="page-header">{active?.title}</div>

        {page === 'home' && <HomePage setPage={setPage} />}
        {page === 'diet' && <DietPage />}
        {page === 'workout' && <WorkoutPage />}
        {page === 'progress' && <ProgressPage />}
      </div>

      <nav className="bottom-nav">
        {NAV.map(item => (
          <button key={item.key} className={`nav-btn ${page === item.key ? 'active' : ''}`} onClick={() => setPage(item.key)}>
            <span className="icon">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
