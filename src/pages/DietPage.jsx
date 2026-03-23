import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import { generateDietPlan } from '../services/groq'

function MacroBar({ label, value, target, color }) {
  const pct = Math.min(100, (value / target) * 100)
  return (
    <div className="macro-bar-wrap">
      <div className="macro-bar-header">
        <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
        <span style={{ color, fontWeight: '600' }}>{value}/{target}g</span>
      </div>
      <div className="macro-bar-track">
        <div className="macro-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  )
}

const MEAL_TYPES = ['Breakfast', 'Mid-morning', 'Lunch', 'Pre-workout', 'Dinner']

export default function DietPage() {
  const { profile } = useAuth()
  const [tab, setTab] = useState('log')
  const [logs, setLogs] = useState([])
  const [plan, setPlan] = useState(null)
  const [loadingPlan, setLoadingPlan] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [activeDay, setActiveDay] = useState(0)
  const [form, setForm] = useState({ food_name: '', calories: '', protein: '', carbs: '', fats: '', meal_type: 'Breakfast' })
  const [error, setError] = useState('')

  useEffect(() => { loadToday(); loadPlan() }, [])

  async function loadToday() {
    const today = new Date().toISOString().split('T')[0]
    const { data } = await supabase.from('food_logs').select('*').eq('logged_at', today).order('created_at', { ascending: false })
    setLogs(data || [])
  }

  async function loadPlan() {
    const { data } = await supabase.from('diet_plans').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle()
    if (data?.plan_data) setPlan(data.plan_data)
  }

  async function genPlan() {
    if (!profile) return setError('Complete your profile first')
    setLoadingPlan(true); setError('')
    try {
      const result = await generateDietPlan(profile)
      setPlan(result)
      const { data: { user } } = await supabase.auth.getUser()
      await supabase.from('diet_plans').insert({ user_id: user.id, plan_data: result })
      setTab('plan')
    } catch (e) { setError(e.message) }
    setLoadingPlan(false)
  }

  async function saveFood(e) {
    e.preventDefault()
    if (!form.food_name) return setError('Enter food name')
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('food_logs').insert({ user_id: user.id, ...form, calories: +form.calories || 0, protein: +form.protein || 0, carbs: +form.carbs || 0, fats: +form.fats || 0 })
    setSaving(false); setShowModal(false)
    setForm({ food_name: '', calories: '', protein: '', carbs: '', fats: '', meal_type: 'Breakfast' })
    loadToday()
  }

  const totalCals = logs.reduce((s, f) => s + (f.calories || 0), 0)
  const totalProtein = Math.round(logs.reduce((s, f) => s + (f.protein || 0), 0))
  const totalCarbs = Math.round(logs.reduce((s, f) => s + (f.carbs || 0), 0))
  const totalFats = Math.round(logs.reduce((s, f) => s + (f.fats || 0), 0))
  const calTarget = profile ? Math.round(profile.weight * 30 + 500) : 2500
  const proteinTarget = profile ? Math.round(profile.weight * 2) : 130

  return (
    <div>
      <div className="tabs">
        <button className={`tab ${tab === 'log' ? 'active' : ''}`} onClick={() => setTab('log')}>📋 Today's log</button>
        <button className={`tab ${tab === 'plan' ? 'active' : ''}`} onClick={() => setTab('plan')}>🥗 Meal plan</button>
      </div>

      {tab === 'log' ? (
        <div className="page">
          <div className="card">
            <p style={{ fontWeight: '600', marginBottom: '12px' }}>Today's macros</p>
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <span style={{ fontSize: '32px', fontWeight: '700', color: 'var(--accent)' }}>{totalCals}</span>
              <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}> / {calTarget} kcal</span>
            </div>
            <MacroBar label="Protein" value={totalProtein} target={proteinTarget} color="#22C55E" />
            <MacroBar label="Carbs" value={totalCarbs} target={Math.round(calTarget * 0.5 / 4)} color="#F59E0B" />
            <MacroBar label="Fats" value={totalFats} target={Math.round(calTarget * 0.25 / 9)} color="#FF6584" />
          </div>

          <p className="section-title">Logged foods</p>
          {logs.length === 0 && <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>No food logged today. Add your first meal!</p>}
          {logs.map(log => (
            <div key={log.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div>
                <p style={{ fontWeight: '500', fontSize: '14px' }}>{log.food_name}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '2px' }}>{log.meal_type}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ color: 'var(--accent)', fontWeight: '600', fontSize: '14px' }}>{log.calories} kcal</p>
                <p style={{ color: 'var(--success)', fontSize: '12px' }}>{log.protein}g protein</p>
              </div>
            </div>
          ))}
          {error && <p style={{ color: 'var(--danger)', fontSize: '13px', marginBottom: '8px' }}>{error}</p>}
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Log food</button>
        </div>
      ) : (
        <div className="page">
          {!plan ? (
            <div className="empty-state">
              <span className="emoji">🥘</span>
              <h3>No meal plan yet</h3>
              <p>Generate your personalised 7-day Indian diet plan with exact portions for roti, dal, chicken, eggs and more</p>
              {error && <p style={{ color: 'var(--danger)', fontSize: '13px', marginBottom: '12px' }}>{error}</p>}
              <button className="btn btn-primary" onClick={genPlan} disabled={loadingPlan}>
                {loadingPlan ? <><span className="spinner" /> &nbsp;Generating with AI...</> : 'Generate my diet plan 🚀'}
              </button>
            </div>
          ) : (
            <>
              <div className="card">
                <p style={{ fontWeight: '600', marginBottom: '12px' }}>Daily targets</p>
                <div style={{ display: 'flex', justifyContent: 'space-around' }}>
                  {[['Calories', plan.dailyTargets?.calories, 'var(--accent)'],
                    ['Protein', `${plan.dailyTargets?.protein}g`, 'var(--success)'],
                    ['Carbs', `${plan.dailyTargets?.carbs}g`, 'var(--warning)'],
                    ['Fats', `${plan.dailyTargets?.fats}g`, 'var(--primary)']].map(([label, val, color]) => (
                    <div key={label} style={{ textAlign: 'center' }}>
                      <p style={{ fontSize: '18px', fontWeight: '700', color }}>{val}</p>
                      <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="scroll-row" style={{ marginBottom: '16px' }}>
                {(plan.weekPlan || []).map((d, i) => (
                  <button key={i} className={`chip ${activeDay === i ? 'active' : ''}`} onClick={() => setActiveDay(i)}>
                    {d.day?.slice(0, 3)}
                  </button>
                ))}
              </div>

              {(plan.weekPlan?.[activeDay]?.meals || []).map((meal, i) => (
                <div key={i} className="card" style={{ marginBottom: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <p style={{ fontWeight: '600' }}>{meal.name}</p>
                    <p style={{ color: 'var(--accent)', fontSize: '13px' }}>{meal.calories} kcal</p>
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: '8px' }}>{meal.time}</p>
                  {(meal.items || []).map((item, j) => <p key={j} style={{ fontSize: '13px', color: 'var(--text)', marginTop: '4px' }}>• {item}</p>)}
                  {meal.protein > 0 && <p style={{ color: 'var(--success)', fontSize: '12px', marginTop: '8px' }}>Protein: {meal.protein}g</p>}
                </div>
              ))}

              {plan.tips?.length > 0 && (
                <div className="card" style={{ borderColor: 'rgba(108,99,255,0.3)' }}>
                  <p style={{ color: 'var(--primary)', fontWeight: '600', marginBottom: '8px' }}>💡 Nutrition tips</p>
                  {plan.tips.map((tip, i) => <p key={i} style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '6px' }}>• {tip}</p>)}
                </div>
              )}

              <button className="btn btn-secondary" style={{ marginTop: '8px' }} onClick={genPlan} disabled={loadingPlan}>
                {loadingPlan ? <><span className="spinner" /> &nbsp;Regenerating...</> : 'Regenerate plan 🔄'}
              </button>
            </>
          )}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-box">
            <p className="modal-title">Log food</p>
            <form onSubmit={saveFood} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input className="input" placeholder="Food name (e.g. 2 rotis with dal)" value={form.food_name} onChange={e => setForm(f => ({ ...f, food_name: e.target.value }))} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input className="input" type="number" placeholder="Calories" value={form.calories} onChange={e => setForm(f => ({ ...f, calories: e.target.value }))} />
                <input className="input" type="number" placeholder="Protein (g)" value={form.protein} onChange={e => setForm(f => ({ ...f, protein: e.target.value }))} />
                <input className="input" type="number" placeholder="Carbs (g)" value={form.carbs} onChange={e => setForm(f => ({ ...f, carbs: e.target.value }))} />
                <input className="input" type="number" placeholder="Fats (g)" value={form.fats} onChange={e => setForm(f => ({ ...f, fats: e.target.value }))} />
              </div>
              <div className="scroll-row">
                {MEAL_TYPES.map(t => <button key={t} type="button" className={`chip ${form.meal_type === t ? 'active' : ''}`} onClick={() => setForm(f => ({ ...f, meal_type: t }))}>{t}</button>)}
              </div>
              {error && <p style={{ color: 'var(--danger)', fontSize: '13px' }}>{error}</p>}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <span className="spinner" /> : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
