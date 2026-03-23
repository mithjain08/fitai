import { createClient } from '@supabase/supabase-js'

// ✅ Replace with your Supabase values from https://supabase.com → Settings → API
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://ogpkrioyfwziozhikwvd.supabase.co'
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ncGtyaW95Znd6aW96aGlrd3ZkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQxMTMxNjMsImV4cCI6MjA4OTY4OTE2M30.f-7I_rqDnegak1mu6ttQoah-qkQT2C5bByK5IKpJspI'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
