import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

const steps = [
  { key: 'name', label: "What's your name?", placeholder: 'Your name', type: 'text', emoji: '👋' },
  { key: 'age', label: 'How old are you?', placeholder: 'e.g. 17', type: 'number', emoji: '🎂' },
  { key: 'weight', label: 'Current weight (kg)?', placeholder: 'e.g. 65', type: 'number', emoji: '⚖️' },
  { key: 'height', label: 'Height (cm)?', placeholder: 'e.g. 175', type: 'number', emoji: '📏' },
]

export default function OnboardingPage() {
  const { updateProfile } = useAuth()
  const [step, setStep] = useState(0)
  const [values, setValues] = useState({ name: '', age: '', weight: '', height: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleNext(e) {
    e.preventDefault()
    const current = steps[step]
    if (!values[current.key]) return setError('Please fill in this field')
    setError('')
    if (step < steps.length - 1) { setStep(s => s + 1); return }
    setLoading(true)
    const { error: err } = await updateProfile({
      name: values.name,
      age: parseInt(values.age),
      weight: parseFloat(values.weight),
      height: parseFloat(values.height),
      food_preference: 'Indian',
      goal: 'Build lean muscle',
    })
    setLoading(false)
    if (err) setError(err.message)
  }

  const current = steps[step]
  const progress = ((step + 1) / steps.length) * 100

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>
        <div style={{ height: '4px', background: 'var(--border)', borderRadius: '2px', marginBottom: '8px', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${progress}%`, background: 'var(--primary)', borderRadius: '2px', transition: 'width 0.4s' }} />
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '40px' }}>Step {step + 1} of {steps.length}</p>

        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ fontSize: '56px' }}>{current.emoji}</div>
          <h2 style={{ fontSize: '26px', fontWeight: '700', marginTop: '16px' }}>{current.label}</h2>
        </div>

        <form onSubmit={handleNext} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input
            className="input"
            type={current.type}
            placeholder={current.placeholder}
            value={values[current.key]}
            onChange={e => setValues(v => ({ ...v, [current.key]: e.target.value }))}
            style={{ textAlign: 'center', fontSize: '20px', padding: '16px' }}
            autoFocus
          />

          {step === steps.length - 1 && (
            <div style={{ background: 'rgba(108,99,255,0.1)', border: '1px solid rgba(108,99,255,0.3)', borderRadius: 'var(--radius-sm)', padding: '12px 16px' }}>
              <p style={{ fontSize: '14px', fontWeight: '600' }}>🍛 Food preference: Indian</p>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>AI will create your personalised Indian diet plan</p>
            </div>
          )}

          {error && <p style={{ color: 'var(--danger)', fontSize: '13px' }}>{error}</p>}

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? <span className="spinner" /> : null}
            {step === steps.length - 1 ? 'Start my journey 🚀' : 'Next →'}
          </button>
        </form>
      </div>
    </div>
  )
}
