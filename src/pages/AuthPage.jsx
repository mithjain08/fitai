import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function AuthPage() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email || !password) return setError('Fill in all fields')
    setLoading(true); setError(''); setSuccess('')
    const fn = mode === 'login' ? signIn : signUp
    const { error: err } = await fn(email, password)
    setLoading(false)
    if (err) setError(err.message)
    else if (mode === 'signup') setSuccess('Account created! Check your email to confirm, then log in.')
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ fontSize: '64px' }}>💪</div>
          <h1 style={{ fontSize: '36px', fontWeight: '700', marginTop: '12px' }}>FitAI</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '6px' }}>Your AI-powered physique coach</p>
        </div>

        <div className="card">
          <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '20px' }}>
            {mode === 'login' ? 'Welcome back' : 'Create account'}
          </h2>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input className="input" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
            <input className="input" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />

            {error && <p style={{ color: 'var(--danger)', fontSize: '13px' }}>{error}</p>}
            {success && <p style={{ color: 'var(--success)', fontSize: '13px' }}>{success}</p>}

            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? <span className="spinner" /> : null}
              {mode === 'login' ? 'Log In' : 'Sign Up'}
            </button>
          </form>

          <button
            onClick={() => { setMode(m => m === 'login' ? 'signup' : 'login'); setError(''); setSuccess('') }}
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginTop: '16px', width: '100%', fontSize: '14px' }}
          >
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <span style={{ color: 'var(--primary)', fontWeight: '600' }}>
              {mode === 'login' ? 'Sign up' : 'Log in'}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
