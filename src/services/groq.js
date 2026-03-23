// ✅ Replace with your free Groq key from https://console.groq.com
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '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'
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'

async function groqChat(messages, jsonMode = false) {
  const body = {
    model: 'llama-3.3-70b-versatile',
    messages,
    temperature: 0.7,
    max_tokens: 2048,
  }
  if (jsonMode) body.response_format = { type: 'json_object' }

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_API_KEY}` },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Groq error: ${await res.text()}`)
  const data = await res.json()
  return data.choices[0].message.content
}

async function groqVision(base64Image, prompt) {
  const body = {
    model: 'meta-llama/llama-4-scout-17b-16e-instruct',
    messages: [{
      role: 'user',
      content: [
        { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64Image}` } },
        { type: 'text', text: prompt },
      ],
    }],
    max_tokens: 1024,
  }
  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_API_KEY}` },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Groq Vision error: ${await res.text()}`)
  const data = await res.json()
  return data.choices[0].message.content
}

export async function generateDietPlan(profile) {
  const prompt = `You are a professional sports nutritionist specialising in Indian diets.
User: Age ${profile.age}, Weight ${profile.weight}kg, Height ${profile.height}cm, Goal: Build lean muscle, Diet: Indian (roti, dal, sabzi, eggs, chicken, paneer, curd, milk, sprouts).

Generate a detailed 7-day Indian diet plan. Return ONLY valid JSON:
{
  "dailyTargets": { "calories": 0, "protein": 0, "carbs": 0, "fats": 0 },
  "weekPlan": [
    { "day": "Monday", "meals": [{ "time": "7:00 AM", "name": "Breakfast", "items": ["2 eggs boiled", "2 whole wheat rotis", "1 cup milk"], "calories": 450, "protein": 28 }] }
  ],
  "groceryList": ["eggs", "chicken breast", "dal", "roti"],
  "tips": ["Eat protein with every meal"]
}`
  const response = await groqChat([{ role: 'user', content: prompt }], true)
  return JSON.parse(response)
}

export async function generateWorkoutSplit(profile) {
  const prompt = `You are an expert fitness coach. Create a workout split for: Age ${profile.age}, Goal: Build lean muscle, 5 days/week, full gym access.
Decide best split (PPL recommended for beginners). Return ONLY valid JSON:
{
  "splitName": "Push Pull Legs",
  "splitReason": "Best for beginners to build overall muscle",
  "schedule": [
    { "day": "Monday", "focus": "Push - Chest, Shoulders, Triceps", "exercises": [
      { "name": "Bench Press", "sets": 4, "reps": "8-10", "rest": "90s", "muscleGroup": "Chest", "youtubeQuery": "bench press proper form tutorial" }
    ]}
  ],
  "restDays": ["Saturday", "Sunday"],
  "generalTips": ["Progressive overload is key"]
}`
  const response = await groqChat([{ role: 'user', content: prompt }], true)
  return JSON.parse(response)
}

export async function analysePhoto(base64Image) {
  return await groqVision(base64Image,
    `You are a professional physique coach. Analyse this gym progress photo of a 17-18 year old trying to build muscle.
Provide: 1) Overall assessment 2) Well-developed muscles 3) Muscles needing more work (be specific) 4) Posture/symmetry 5) Specific training recommendations 6) Estimated body fat range 7) Motivation.
Be honest, constructive and encouraging. 200-300 words.`)
}
