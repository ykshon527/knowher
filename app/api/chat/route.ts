import { NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { buildSystemPrompt } from '@/lib/her-profile'
import { supabaseAdmin } from '@/lib/supabase'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(request: Request) {
  const { messages, cyclePhase, cravings, wishlist, dateIdeas } = await request.json()

  const systemPrompt = `${buildSystemPrompt()}

CURRENT CYCLE CONTEXT: ${cyclePhase
    ? `She is currently in her ${cyclePhase} phase. Her cravings: ${cravings?.join(', ') || 'not logged'}.`
    : 'No cycle phase logged for today.'}
CURRENT WISHLIST TOP ITEMS: ${wishlist?.slice(0, 8).map((w: { name: string }) => w.name).join(', ') || 'see wishlist section'}
SAVED DATE IDEAS: ${dateIdeas?.slice(0, 6).map((d: { idea: string }) => d.idea).join(', ') || 'see dates section'}

You are speaking directly to her boyfriend. Be warm, specific, and genuinely helpful. 
Max 150 words unless the question genuinely needs more depth.`

  try {
    const response = await anthropic.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 512,
      system: systemPrompt,
      messages,
    })

    const reply = response.content.map(b => b.type === 'text' ? b.text : '').join('')

    // Optionally persist chat history to DB
    const admin = supabaseAdmin()
    const lastUserMsg = messages[messages.length - 1]
    if (lastUserMsg?.role === 'user') {
      await admin.from('chat_messages').insert([
        { role: 'user', content: lastUserMsg.content },
        { role: 'assistant', content: reply },
      ])
    }

    return NextResponse.json({ reply })
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json({ error: 'AI unavailable' }, { status: 500 })
  }
}
