import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'

function StatCard({ emoji, label, value, color }) {
  return (
    <div style={{ flex: 1, background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', border: `1px solid ${color}44`, padding: '14px', textAlign: 'center' }}>
      <div style={{ fontSize: '22px' }}>{emoji}</div>
      <div style={{ fontSize: '13px', fontWeight: '700', color, marginTop: '6px' }}>{value}</div>
      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>{label}</div>
    </div>
  )
}

export default function HomePage({ setPage }) {
  const { profile, signOut } = useAuth()
  const [todayCals, setTodayCals] = useState(0)
  const [todayProtein, setTodayProtein] = useState(0)
  const [photoToday, setPhotoToday] = useState(false)
  const [streak, setStreak] = useState(0)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const today = new Date().toISOString().split('T')[0]
    const { data: foods } = await supabase.from('food_logs').select('calories,protein').eq('logged_at', today)
    if (foods) {
      setTodayCals(foods.reduce((s, f) => s + (f.calories || 0), 0))
      setTodayProtein(Math.round(foods.reduce((s, f) => s + (f.protein || 0), 0)))
    }
    const { data: photo } = await supabase.from('progress_photos').select('id').eq('taken_at', today).maybeSingle()
    setPhotoToday(!!photo)
    const { data: allPhotos } = await supabase.from('progress_photos').select('taken_at').order('taken_at', { ascending: false }).limit(30)
    if (allPhotos) setStreak(allPhotos.length)
  }

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const calTarget = profile ? Math.round(profile.weight * 30 + 500) : 2500
  const proteinTarget = profile ? Math.round(profile.weight * 2) : 130

  return (
    <div className="page">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
        <div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{greeting},</p>
          <h1 style={{ fontSize: '28px', fontWeight: '700' }}>{profile?.name || 'Athlete'} 💪</h1>
        </div>
        <button onClick={signOut} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '13px', padding: '8px' }}>Sign out</button>
      </div>

      {/* Stats */}
      <p className="section-title">Today</p>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <StatCard emoji="🔥" label="Calories" value={`${todayCals}/${calTarget}`} color="#FF6584" />
        <StatCard emoji="🥩" label="Protein" value={`${todayProtein}g/${proteinTarget}g`} color="#22C55E" />
        <StatCard emoji="📸" label="Photo" value={photoToday ? '✅ Done' : '❌ Due'} color="#F59E0B" />
      </div>

      {/* Streak */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px', borderColor: '#F59E0B44' }}>
        <span style={{ fontSize: '36px' }}>🔥</span>
        <div>
          <p style={{ fontWeight: '700', fontSize: '16px' }}>{streak} day streak</p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '2px' }}>Consistency is everything</p>
        </div>
      </div>

      {/* Quick actions */}
      <p className="section-title">Quick actions</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
        {[
          { emoji: '🍽', label: 'Log food', color: '#22C55E', page: 'diet' },
          { emoji: '🏋️', label: 'Workout', color: '#6C63FF', page: 'workout' },
          { emoji: '📸', label: 'Progress photo', color: '#FF6584', page: 'progress' },
          { emoji: '📊', label: 'View progress', color: '#F59E0B', page: 'progress' },
        ].map(item => (
          <button key={item.label} onClick={() => setPage(item.page)}
            style={{ background: `${item.color}11`, border: `1px solid ${item.color}44`, borderRadius: 'var(--radius)', padding: '16px', cursor: 'pointer', textAlign: 'center', color: item.color }}>
            <div style={{ fontSize: '28px' }}>{item.emoji}</div>
            <div style={{ fontSize: '13px', fontWeight: '600', marginTop: '8px' }}>{item.label}</div>
          </button>
        ))}
      </div>

      {/* Tip */}
      <div className="card" style={{ borderColor: 'rgba(108,99,255,0.3)' }}>
        <p style={{ fontSize: '14px', fontWeight: '600', color: 'var(--primary)', marginBottom: '6px' }}>💡 Daily tip</p>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
          At {profile?.age || 17}, your body produces maximum natural testosterone — perfect for building muscle. Hit your protein target, sleep 8 hours, and stay consistent. Results will come!
        </p>
      </div>
    </div>
  )
}
