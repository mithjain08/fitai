import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import { generateWorkoutSplit } from '../services/groq'

const DAY_COLORS = ['#6C63FF', '#FF6584', '#22C55E', '#F59E0B', '#06B6D4', '#EC4899', '#8B5CF6']

function ExerciseCard({ exercise, index, done, onToggle }) {
  function openVideo() {
    const q = encodeURIComponent(exercise.youtubeQuery || `${exercise.name} proper form tutorial`)
    window.open(`https://www.youtube.com/results?search_query=${q}`, '_blank')
  }

  return (
    <div onClick={onToggle} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '14px', marginBottom: '8px', opacity: done ? 0.5 : 1, cursor: 'pointer', position: 'relative' }}>
      {done && <span style={{ position: 'absolute', top: '10px', right: '12px', color: 'var(--success)', fontSize: '12px', fontWeight: '700' }}>✓ Done</span>}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1, marginRight: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span style={{ background: 'var(--primary)', color: 'white', borderRadius: '50%', width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '700', flexShrink: 0 }}>{index + 1}</span>
            <p style={{ fontWeight: '600', fontSize: '14px' }}>{exercise.name}</p>
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>📦 {exercise.sets} sets</span>
            <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>🔁 {exercise.reps} reps</span>
            <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>⏱ {exercise.rest}</span>
          </div>
          <p style={{ color: 'var(--primary)', fontSize: '12px', marginTop: '4px' }}>💪 {exercise.muscleGroup}</p>
        </div>
        <button onClick={e => { e.stopPropagation(); openVideo() }}
          style={{ background: 'rgba(255,0,0,0.1)', border: '1px solid rgba(255,0,0,0.3)', borderRadius: '8px', padding: '8px 12px', cursor: 'pointer', textAlign: 'center', flexShrink: 0, color: '#FF4444' }}>
          <div style={{ fontSize: '18px' }}>▶</div>
          <div style={{ fontSize: '10px', marginTop: '2px', fontWeight: '600' }}>Video</div>
        </button>
      </div>
    </div>
  )
}

export default function WorkoutPage() {
  const { profile } = useAuth()
  const [split, setSplit] = useState(null)
  const [loading, setLoading] = useState(false)
  const [activeDayIdx, setActiveDayIdx] = useState(new Date().getDay() === 0 ? 5 : new Date().getDay() - 1)
  const [done, setDone] = useState({})
  const [error, setError] = useState('')
  const [logged, setLogged] = useState(false)

  useEffect(() => { loadSplit() }, [])

  async function loadSplit() {
    const { data } = await supabase.from('workout_splits').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle()
    if (data?.split_data) setSplit(data.split_data)
  }

  async function genSplit() {
    if (!profile) return setError('Complete your profile first')
    setLoading(true); setError('')
    try {
      const result = await generateWorkoutSplit(profile)
      setSplit(result)
      const { data: { user } } = await supabase.auth.getUser()
      await supabase.from('workout_splits').insert({ user_id: user.id, split_data: result })
    } catch (e) { setError(e.message) }
    setLoading(false)
  }

  async function logWorkout() {
    const day = split?.schedule?.[activeDayIdx]
    if (!day) return
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('workout_logs').insert({
      user_id: user.id, day_name: day.day, focus: day.focus,
      exercises_done: Object.keys(done).filter(k => done[k]),
    })
    setDone({}); setLogged(true)
    setTimeout(() => setLogged(false), 3000)
  }

  const activeDay = split?.schedule?.[activeDayIdx]
  const doneCount = Object.values(done).filter(Boolean).length
  const totalEx = activeDay?.exercises?.length || 0

  return (
    <div>
      <div className="page">
        {!split ? (
          <div className="empty-state">
            <span className="emoji">🏋️</span>
            <h3>No workout split yet</h3>
            <p>AI will decide the best split for your goal and build a full program. Every exercise has a YouTube video link for proper form.</p>
            {error && <p style={{ color: 'var(--danger)', fontSize: '13px', marginBottom: '12px' }}>{error}</p>}
            <button className="btn btn-primary" onClick={genSplit} disabled={loading}>
              {loading ? <><span className="spinner" /> &nbsp;Building your split...</> : 'Generate my workout split 🚀'}
            </button>
          </div>
        ) : (
          <>
            <div className="card" style={{ borderColor: 'rgba(108,99,255,0.4)', marginBottom: '16px' }}>
              <p style={{ fontSize: '18px', fontWeight: '700', color: 'var(--primary)' }}>{split.splitName}</p>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: '1.5' }}>{split.splitReason}</p>
            </div>

            <div className="scroll-row" style={{ marginBottom: '16px' }}>
              {(split.schedule || []).map((day, i) => (
                <button key={i}
                  className={`chip ${activeDayIdx === i ? 'active' : ''}`}
                  style={activeDayIdx === i ? { background: DAY_COLORS[i % DAY_COLORS.length], borderColor: DAY_COLORS[i % DAY_COLORS.length] } : {}}
                  onClick={() => { setActiveDayIdx(i); setDone({}) }}>
                  {day.day?.slice(0, 3)}
                </button>
              ))}
            </div>

            {activeDay && (
              <>
                <div className="card" style={{ borderColor: `${DAY_COLORS[activeDayIdx % DAY_COLORS.length]}55`, marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <p style={{ fontSize: '16px', fontWeight: '700' }}>{activeDay.day}</p>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>{activeDay.focus}</p>
                  </div>
                  {totalEx > 0 && (
                    <div style={{ background: 'rgba(34,197,94,0.15)', padding: '6px 14px', borderRadius: '999px', border: '1px solid rgba(34,197,94,0.3)' }}>
                      <p style={{ color: 'var(--success)', fontWeight: '700', fontSize: '14px' }}>{doneCount}/{totalEx}</p>
                    </div>
                  )}
                </div>

                {activeDay.exercises?.length > 0 ? (
                  <>
                    <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: '10px' }}>Tap exercise to mark done • Tap ▶ for YouTube video</p>
                    {activeDay.exercises.map((ex, i) => (
                      <ExerciseCard key={i} exercise={ex} index={i} done={!!done[ex.name]} onToggle={() => setDone(d => ({ ...d, [ex.name]: !d[ex.name] }))} />
                    ))}
                    {doneCount > 0 && (
                      <button className="btn btn-success" style={{ marginTop: '8px' }} onClick={logWorkout}>
                        {logged ? '✅ Workout logged!' : `Log workout (${doneCount} exercises done)`}
                      </button>
                    )}
                  </>
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px 0' }}>
                    <p style={{ fontSize: '40px' }}>😴</p>
                    <p style={{ fontWeight: '700', fontSize: '18px', marginTop: '12px' }}>Rest day</p>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '6px' }}>Muscles grow during recovery. Take it easy today.</p>
                  </div>
                )}
              </>
            )}

            {split.generalTips?.length > 0 && (
              <div className="card" style={{ borderColor: 'rgba(108,99,255,0.3)', marginTop: '16px' }}>
                <p style={{ color: 'var(--primary)', fontWeight: '600', marginBottom: '8px' }}>💡 General tips</p>
                {split.generalTips.map((tip, i) => <p key={i} style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '6px', lineHeight: '1.5' }}>• {tip}</p>)}
              </div>
            )}

            <button className="btn btn-secondary" style={{ marginTop: '12px' }} onClick={genSplit} disabled={loading}>
              {loading ? <><span className="spinner" /> &nbsp;Regenerating...</> : 'Regenerate split 🔄'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
