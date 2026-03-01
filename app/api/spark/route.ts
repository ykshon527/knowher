import { NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { buildSystemPrompt } from '@/lib/her-profile'
import { supabaseAdmin } from '@/lib/supabase'
import { format } from 'date-fns'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const cyclePhase = searchParams.get('phase')
  const cravings = searchParams.get('cravings')
  const forceNew = searchParams.get('force') === 'true'

  const today = format(new Date(), 'yyyy-MM-dd')
  const admin = supabaseAdmin()

  // Check DB cache first
  if (!forceNew) {
    const { data: cached } = await admin
      .from('spark_cache')
      .select('*')
      .eq('date', today)
      .single()

    if (cached) {
      return NextResponse.json({ idea: cached.idea_html, why: cached.why, cached: true })
    }
  }

  // Generate fresh spark
  const now = new Date()
  const dayName = DAYS[now.getDay()]
  const isWeekend = now.getDay() === 0 || now.getDay() === 6
  const phaseCtx = cyclePhase
    ? `She is in her ${cyclePhase} phase today. Cravings: ${cravings || 'not logged'}.`
    : 'No cycle phase logged for today.'

  try {
    const response = await anthropic.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 200,
      system: buildSystemPrompt(),
      messages: [{
        role: 'user',
        content: `Today is ${dayName} (${isWeekend ? 'weekend' : 'weekday'}). ${phaseCtx}

Generate ONE specific, romantic relationship spark idea for her boyfriend to do TODAY.
It must feel deeply personal to who she actually is — reference her real interests.

Respond ONLY in valid JSON (no markdown):
{"idea": "one vivid sentence", "why": "1-2 sentences on why this works for her"}`
      }]
    })

    const raw = response.content.map(b => b.type === 'text' ? b.text : '').join('').trim()
    let parsed: { idea: string; why: string }
    try {
      parsed = JSON.parse(raw)
    } catch {
      parsed = { idea: 'Pick up her favorite matcha on the way over — no reason needed.', why: 'Acts of service are her love language.' }
    }

    // Add italic emphasis to quoted phrases
    const ideaHTML = parsed.idea.replace(/[""]([^"""]+)["""]/g, '<em>$1</em>')

    // Save to DB cache (upsert in case of race condition)
    await admin.from('spark_cache').upsert({
      date: today,
      idea_html: ideaHTML,
      why: parsed.why,
    }, { onConflict: 'date' })

    return NextResponse.json({ idea: ideaHTML, why: parsed.why, cached: false })
  } catch (error) {
    console.error('Spark API error:', error)
    return NextResponse.json({
      idea: 'Pick up her favorite matcha on the way over — no reason needed.',
      why: 'Small, specific acts of service are her primary love language.',
      cached: false,
    })
  }
}
