import { useState, useEffect, useRef } from 'react'
import { supabase } from '../services/supabase'
import { analysePhoto } from '../services/groq'

export default function ProgressPage() {
  const [tab, setTab] = useState('today')
  const [frontFile, setFrontFile] = useState(null)
  const [backFile, setBackFile] = useState(null)
  const [frontPreview, setFrontPreview] = useState(null)
  const [backPreview, setBackPreview] = useState(null)
  const [analysing, setAnalysing] = useState(false)
  const [analysis, setAnalysis] = useState('')
  const [photos, setPhotos] = useState([])
  const [activePhoto, setActivePhoto] = useState(null)
  const [saved, setSaved] = useState(false)
  const frontRef = useRef(); const backRef = useRef()

  useEffect(() => { loadPhotos() }, [])

  async function loadPhotos() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase.from('progress_photos').select('*').eq('user_id', user.id).order('taken_at', { ascending: false })
    setPhotos(data || [])
  }

  function pickFile(side, e) {
    const file = e.target.files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    if (side === 'front') { setFrontFile(file); setFrontPreview(url) }
    else { setBackFile(file); setBackPreview(url) }
  }

  function toBase64(file) {
    return new Promise((res, rej) => {
      const r = new FileReader()
      r.onload = () => res(r.result.split(',')[1])
      r.onerror = rej
      r.readAsDataURL(file)
    })
  }

  async function saveAndAnalyse() {
    if (!frontFile && !backFile) return
    setAnalysing(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      let frontUrl = frontPreview, backUrl = backPreview, aiResult = ''

      // Upload front photo to Supabase storage
      if (frontFile) {
        const path = `${user.id}/front_${Date.now()}.jpg`
        const { error: upErr } = await supabase.storage.from('progress-photos').upload(path, frontFile, { contentType: 'image/jpeg', upsert: true })
        if (!upErr) {
          const { data: { publicUrl } } = supabase.storage.from('progress-photos').getPublicUrl(path)
          frontUrl = publicUrl
        }
        // AI analysis
        const b64 = await toBase64(frontFile)
        aiResult = await analysePhoto(b64)
        setAnalysis(aiResult)
      }

      // Upload back photo
      if (backFile) {
        const path = `${user.id}/back_${Date.now()}.jpg`
        const { error: upErr } = await supabase.storage.from('progress-photos').upload(path, backFile, { contentType: 'image/jpeg', upsert: true })
        if (!upErr) {
          const { data: { publicUrl } } = supabase.storage.from('progress-photos').getPublicUrl(path)
          backUrl = publicUrl
        }
      }

      await supabase.from('progress_photos').insert({
        user_id: user.id,
        front_photo_url: frontUrl,
        back_photo_url: backUrl,
        ai_analysis: aiResult,
      })
      setSaved(true)
      loadPhotos()
    } catch (e) {
      setAnalysis(`Error: ${e.message}`)
    }
    setAnalysing(false)
  }

  return (
    <div>
      <div className="tabs">
        <button className={`tab ${tab === 'today' ? 'active' : ''}`} onClick={() => setTab('today')}>📸 Take photo</button>
        <button className={`tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>📅 History ({photos.length})</button>
      </div>

      {tab === 'today' ? (
        <div className="page">
          <div className="card" style={{ borderColor: 'rgba(34,197,94,0.3)', marginBottom: '16px' }}>
            <p style={{ fontWeight: '600', fontSize: '14px', marginBottom: '8px' }}>📐 Tips for best results</p>
            {['Same time daily (morning, fasted)', 'Same lighting and spot', 'Shorts only, neutral stance', 'Arms slightly away from body'].map((t, i) => (
              <p key={i} style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '4px' }}>• {t}</p>
            ))}
          </div>

          <p className="section-title">Today's photos</p>
          <div className="photo-grid">
            <div className="photo-slot" onClick={() => frontRef.current.click()}>
              {frontPreview
                ? <img src={frontPreview} alt="front" />
                : <><span style={{ fontSize: '36px' }}>📸</span><p className="photo-slot-label">Front</p><p className="photo-slot-hint">Tap to select</p></>
              }
            </div>
            <div className="photo-slot" onClick={() => backRef.current.click()}>
              {backPreview
                ? <img src={backPreview} alt="back" />
                : <><span style={{ fontSize: '36px' }}>📸</span><p className="photo-slot-label">Back</p><p className="photo-slot-hint">Tap to select</p></>
              }
            </div>
          </div>

          <input ref={frontRef} type="file" accept="image/*" capture="user" style={{ display: 'none' }} onChange={e => pickFile('front', e)} />
          <input ref={backRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={e => pickFile('back', e)} />

          <button className="btn btn-primary" onClick={saveAndAnalyse} disabled={analysing || (!frontFile && !backFile)} style={{ opacity: (!frontFile && !backFile) ? 0.5 : 1 }}>
            {analysing ? <><span className="spinner" /> &nbsp;Analysing with AI...</> : saved ? '✅ Saved! Analyse again' : 'Save & Analyse with AI 🤖'}
          </button>

          {analysis && (
            <div className="analysis-box">
              <h4>🤖 AI Physique Analysis</h4>
              <p style={{ whiteSpace: 'pre-line' }}>{analysis}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="page">
          {photos.length === 0 ? (
            <div className="empty-state">
              <span className="emoji">📷</span>
              <h3>No photos yet</h3>
              <p>Start taking daily progress photos to track your muscle growth over time</p>
            </div>
          ) : (
            photos.map(photo => (
              <div key={photo.id} className="card" style={{ cursor: 'pointer', overflow: 'hidden', padding: 0, marginBottom: '12px' }} onClick={() => setActivePhoto(photo)}>
                <div style={{ display: 'grid', gridTemplateColumns: photo.front_photo_url && photo.back_photo_url ? '1fr 1fr' : '1fr', height: '180px' }}>
                  {photo.front_photo_url && <img src={photo.front_photo_url} alt="front" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  {photo.back_photo_url && <img src={photo.back_photo_url} alt="back" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                </div>
                <div style={{ padding: '12px 14px' }}>
                  <p style={{ fontWeight: '600', fontSize: '14px' }}>
                    {new Date(photo.taken_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                  {photo.ai_analysis && (
                    <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '4px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      {photo.ai_analysis}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Photo detail modal */}
      {activePhoto && (
        <div className="modal-overlay" onClick={() => setActivePhoto(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxHeight: '90vh', overflowY: 'auto' }}>
            <p style={{ fontWeight: '700', fontSize: '16px', marginBottom: '12px' }}>
              {new Date(activePhoto.taken_at).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
              {activePhoto.front_photo_url && <img src={activePhoto.front_photo_url} alt="front" style={{ width: '100%', borderRadius: '8px', aspectRatio: '3/4', objectFit: 'cover' }} />}
              {activePhoto.back_photo_url && <img src={activePhoto.back_photo_url} alt="back" style={{ width: '100%', borderRadius: '8px', aspectRatio: '3/4', objectFit: 'cover' }} />}
            </div>
            {activePhoto.ai_analysis && (
              <div className="analysis-box">
                <h4>🤖 AI Analysis</h4>
                <p style={{ whiteSpace: 'pre-line' }}>{activePhoto.ai_analysis}</p>
              </div>
            )}
            <button className="btn btn-secondary" style={{ marginTop: '16px' }} onClick={() => setActivePhoto(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  )
}
