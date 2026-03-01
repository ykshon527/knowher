'use client'
import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { format } from 'date-fns'
import type { WishlistItem, CycleDay, Craving, DateIdea, TravelDestination, SparkCache, PersonalityTrait, ConflictNote, Phase } from '@/types/database'

interface Props {
  initialData: {
    wishlist: WishlistItem[]
    cycleDays: CycleDay[]
    cravings: Craving[]
    dateIdeas: DateIdea[]
    travel: TravelDestination[]
    personality: PersonalityTrait[]
    conflict: ConflictNote[]
    sparkCache: SparkCache | null
  }
}

type View = 'dashboard' | 'chat'
type PanelName = 'wishlist' | 'personality' | 'conflict' | 'cycle' | 'dates' | 'travel' | null

interface ChatMessage { role: 'user' | 'assistant'; content: string }

export default function DashboardClient({ initialData }: Props) {
  const [view, setView] = useState<View>('dashboard')
  const [openPanel, setOpenPanel] = useState<PanelName>(null)

  // Data state
  const [wishlist, setWishlist] = useState(initialData.wishlist)
  const [cycleDays, setCycleDays] = useState(initialData.cycleDays)
  const [cravings, setCravings] = useState(initialData.cravings)
  const [dateIdeas, setDateIdeas] = useState(initialData.dateIdeas)
  const [travel, setTravel] = useState(initialData.travel)
  const [personality, setPersonality] = useState(initialData.personality)

  // AI content
  const [aiContent, setAiContent] = useState<Record<string, string>>({})
  const [aiLoading, setAiLoading] = useState<Record<string, boolean>>({})
  const [spark, setSpark] = useState<{ idea: string; why: string } | null>(
    initialData.sparkCache ? { idea: initialData.sparkCache.idea_html, why: initialData.sparkCache.why || '' } : null
  )
  const [sparkLoading, setSparkLoading] = useState(!initialData.sparkCache)

  // Chat
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: "Hey 👋 I'm her personal AI guide. Ask me anything — her wishlist, how she handles conflict, what she needs right now, dream dates, or where she wants to travel next." }
  ])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // Screenshot
  const [screenshotResult, setScreenshotResult] = useState<string | null>(null)
  const [screenshotLoading, setScreenshotLoading] = useState(false)

  const today = format(new Date(), 'yyyy-MM-dd')
  const todayPhase = cycleDays.find(d => d.date === today)?.phase as Phase | undefined
  const todayCravings = cravings.filter(c => c.phase === todayPhase).map(c => c.item)

  // Load spark on mount if not cached
  useEffect(() => {
    if (!spark) fetchSpark()
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  async function fetchSpark(force = false) {
    setSparkLoading(true)
    const params = new URLSearchParams({
      ...(todayPhase && { phase: todayPhase }),
      ...(todayCravings.length && { cravings: todayCravings.join(',') }),
      ...(force && { force: 'true' }),
    })
    const res = await fetch(`/api/spark?${params}`)
    const data = await res.json()
    setSpark({ idea: data.idea, why: data.why })
    setSparkLoading(false)
  }

  async function loadAI(section: string, prompt: string) {
    setAiLoading(p => ({ ...p, [section]: true }))
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: prompt }],
        cyclePhase: todayPhase,
        cravings: todayCravings,
        wishlist,
        dateIdeas,
      }),
    })
    const data = await res.json()
    const formatted = (data.reply || '').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>')
    setAiContent(p => ({ ...p, [section]: formatted }))
    setAiLoading(p => ({ ...p, [section]: false }))
  }

  function handlePanelOpen(name: PanelName) {
    setOpenPanel(name === openPanel ? null : name)
    if (!name || name === openPanel) return
    // Load AI content for panel
    if (name === 'wishlist') loadAI('wishlist', 'Based on her exact lifestyle, give 5 specific gift recommendations. Explain why each suits her personally.')
    if (name === 'personality') loadAI('personality', 'Write an insightful guide about who she is — her INTJ nature, what she needs to feel loved, what most people misunderstand about her.')
    if (name === 'conflict') loadAI('conflict', 'Write a practical conflict guide. Include exactly what to say when she goes cold, a real apology script, and what "giving her space" looks like vs avoidance.')
    if (name === 'dates') loadAI('dates', 'Suggest 6 specific date ideas for her in Washington DC and beyond. Explain why each is perfect for her.')
    if (name === 'travel') loadAI('travel', 'Suggest 4 new travel destinations she would love — wine country, resort vibes, food-focused. Be specific about what to book for her.')
    if (name === 'cycle' && todayPhase) loadAI('cycle', `She is in her ${todayPhase} phase. Write a specific playbook: what to bring, what to do, what NOT to do, and one thing to do TODAY.`)
  }

  // ── WISHLIST ─────────────────────────────────────────────────────────
  async function addWishlistItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const name = (form.elements.namedItem('name') as HTMLInputElement).value.trim()
    if (!name) return
    const { data } = await supabase.from('wishlist_items').insert({ name, detected_by_ai: false }).select().single()
    if (data) { setWishlist(p => [data, ...p]); form.reset() }
  }
  async function removeWishlistItem(id: string) {
    await supabase.from('wishlist_items').delete().eq('id', id)
    setWishlist(p => p.filter(i => i.id !== id))
  }

  // ── SCREENSHOT ───────────────────────────────────────────────────────
  async function handleScreenshot(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setScreenshotLoading(true)
    const formData = new FormData()
    formData.append('image', file)
    const res = await fetch('/api/analyze-screenshot', { method: 'POST', body: formData })
    const data = await res.json()
    setScreenshotResult(data.text)
    if (data.wishlistItem) setWishlist(p => [data.wishlistItem, ...p])
    setScreenshotLoading(false)
  }

  // ── CYCLE ────────────────────────────────────────────────────────────
  async function toggleCycleDay(date: string, currentPhase?: Phase) {
    const next: Record<string | 'none', Phase | null> = { none: 'period', period: 'fertile', fertile: 'pms', pms: null }
    const nextPhase = next[currentPhase || 'none']

    if (!nextPhase) {
      await supabase.from('cycle_days').delete().eq('date', date)
      setCycleDays(p => p.filter(d => d.date !== date))
    } else if (currentPhase) {
      const { data } = await supabase.from('cycle_days').update({ phase: nextPhase }).eq('date', date).select().single()
      if (data) setCycleDays(p => p.map(d => d.date === date ? data : d))
    } else {
      const { data } = await supabase.from('cycle_days').insert({ date, phase: nextPhase }).select().single()
      if (data) setCycleDays(p => [...p, data])
    }
  }

  // ── CRAVINGS ─────────────────────────────────────────────────────────
  async function addCraving(phase: Phase, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const item = (form.elements.namedItem('item') as HTMLInputElement).value.trim()
    if (!item) return
    const { data } = await supabase.from('cravings').insert({ phase, item }).select().single()
    if (data) { setCravings(p => [...p, data]); form.reset() }
  }
  async function removeCraving(id: string) {
    await supabase.from('cravings').delete().eq('id', id)
    setCravings(p => p.filter(c => c.id !== id))
  }

  // ── DATES ─────────────────────────────────────────────────────────────
  async function addDateIdea(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const idea = (form.elements.namedItem('idea') as HTMLInputElement).value.trim()
    if (!idea) return
    const { data } = await supabase.from('date_ideas').insert({ idea, done: false }).select().single()
    if (data) { setDateIdeas(p => [data, ...p]); form.reset() }
  }
  async function removeDateIdea(id: string) {
    await supabase.from('date_ideas').delete().eq('id', id)
    setDateIdeas(p => p.filter(d => d.id !== id))
  }

  // ── TRAVEL ────────────────────────────────────────────────────────────
  async function addTravel(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const name = (form.elements.namedItem('name') as HTMLInputElement).value.trim()
    if (!name) return
    const { data } = await supabase.from('travel_destinations').insert({ name, emoji: '📍', visited: false }).select().single()
    if (data) { setTravel(p => [...p, data]); form.reset() }
  }
  async function removeTravel(id: string) {
    await supabase.from('travel_destinations').delete().eq('id', id)
    setTravel(p => p.filter(t => t.id !== id))
  }

  // ── CHAT ──────────────────────────────────────────────────────────────
  async function sendChat() {
    const q = chatInput.trim()
    if (!q || chatLoading) return
    setChatInput('')
    const newMessages: ChatMessage[] = [...chatMessages, { role: 'user', content: q }]
    setChatMessages(newMessages)
    setChatLoading(true)

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: newMessages.slice(-10), // last 10 messages for context
        cyclePhase: todayPhase,
        cravings: todayCravings,
        wishlist,
        dateIdeas,
      }),
    })
    const data = await res.json()
    setChatMessages(p => [...p, { role: 'assistant', content: data.reply || 'Try again in a moment!' }])
    setChatLoading(false)
  }

  // ── CYCLE HELPERS ─────────────────────────────────────────────────────
  const now = new Date()
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).getDay()
  const todayNum = now.getDate()
  const PHASE_COLORS: Record<Phase, string> = {
    period: 'bg-blush border-accent text-ink',
    fertile: 'bg-green-100 border-green-400 text-green-900',
    pms: 'bg-purple-100 border-purple-300 text-purple-900',
  }
  const PHASE_LABELS: Record<Phase, string> = {
    period: '🌹 Period phase',
    fertile: '🌿 Fertile phase',
    pms: '🌙 PMS phase',
  }

  const G = ({ children, delay = 0 }: { children: React.ReactNode, delay?: number }) => (
    <div className="animate-fade-up" style={{ animationDelay: `${delay}ms` }}>{children}</div>
  )

  return (
    <div className="min-h-screen bg-cream">
      {/* Ambient glows */}
      <div className="fixed top-0 right-0 w-[600px] h-[600px] pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(201,169,110,0.1) 0%, transparent 65%)', transform: 'translate(30%, -30%)', zIndex: 0 }} />
      <div className="fixed bottom-0 left-0 w-[400px] h-[400px] pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(212,133,106,0.07) 0%, transparent 65%)', transform: 'translate(-30%, 30%)', zIndex: 0 }} />

      {/* HEADER */}
      <header className="sticky top-0 z-50 flex items-center justify-between px-6 md:px-12 py-5 border-b border-border bg-cream/90 backdrop-blur-md">
        <div className="font-serif text-2xl font-normal text-ink">
          know <em className="italic" style={{ color: 'var(--gold)' }}>her</em>
        </div>
        <nav className="flex gap-1">
          {(['dashboard', 'chat'] as View[]).map(v => (
            <button key={v} onClick={() => setView(v)}
              className={`px-4 py-2 rounded-full text-xs font-sans tracking-wide capitalize transition-all ${view === v ? 'bg-ink text-gold-light' : 'text-muted hover:bg-warm hover:text-ink'}`}
              style={view === v ? { color: 'var(--gold-light)' } : {}}>
              {v === 'dashboard' ? 'Dashboard' : 'Ask Her AI'}
            </button>
          ))}
        </nav>
      </header>

      {view === 'dashboard' && (
        <main className="relative z-10 max-w-5xl mx-auto px-4 md:px-6 pb-20">
          {/* HERO */}
          <G><div className="text-center py-16 md:py-20">
            <p className="text-xs tracking-widest uppercase mb-4" style={{ color: 'var(--gold)' }}>a love guide — made by her, for you</p>
            <h1 className="font-serif text-5xl md:text-7xl font-normal text-ink leading-tight mb-4">
              Everything you need<br />to love <em className="italic" style={{ color: 'var(--gold)' }}>her right</em>
            </h1>
            <p className="text-sm text-muted font-light leading-relaxed max-w-md mx-auto">She's given you the map. All you have to do is show up.</p>
            <div className="flex flex-wrap gap-2 justify-center mt-6">
              {['🧘 Pilates 6yrs','🌿 Matcha devotee','🏖️ SoCal girl','📚 INTJ','🎓 Harvey Mudd','💻 Scale AI','🇰🇷 Korean-American','♊ Gemini'].map(p => (
                <span key={p} className="bg-warm border border-border rounded-full px-3 py-1 text-xs text-muted">{p}</span>
              ))}
            </div>
          </div></G>

          {/* PROFILE STRIP */}
          <G delay={50}><div className="rounded-2xl p-8 mb-8 grid grid-cols-1 md:grid-cols-3 gap-6" style={{ background: 'linear-gradient(135deg, #1e1510 0%, #2d1a0e 50%, #1a1008 100%)' }}>
            {[
              { label: 'Love Languages', value: 'Acts of Service\n& Quality Time' },
              { label: 'MBTI · Saju', value: 'INTJ · May 27, 1997\n7:55am · Daegu, Korea' },
              { label: 'Currently Based', value: 'Washington DC\nScale AI · Data Engineer' },
            ].map(item => (
              <div key={item.label}>
                <div className="text-xs tracking-widest uppercase mb-2 opacity-70" style={{ color: 'var(--gold)' }}>{item.label}</div>
                <div className="font-serif text-base leading-relaxed whitespace-pre-line" style={{ color: 'var(--gold-light)' }}>{item.value}</div>
              </div>
            ))}
          </div></G>

          {/* SPARK WIDGET */}
          <G delay={80}><div className="rounded-2xl p-8 mb-8 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1e1510 0%, #2d1a0e 50%, #1a1008 100%)' }}>
            <div className="absolute top-0 right-0 w-64 h-64 pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(201,169,110,0.12) 0%, transparent 65%)' }} />
            <div className="flex items-start justify-between mb-4 relative z-10">
              <div>
                <p className="text-xs tracking-widest uppercase opacity-70 mb-1" style={{ color: 'var(--gold)' }}>✦ Today's Spark</p>
                <p className="text-xs opacity-40" style={{ color: 'var(--gold-light)' }}>{format(new Date(), 'EEEE, MMMM d')}</p>
              </div>
              <button onClick={() => fetchSpark(true)}
                className="text-xs px-4 py-2 rounded-full border transition-all"
                style={{ background: 'rgba(201,169,110,0.1)', borderColor: 'rgba(201,169,110,0.25)', color: 'var(--gold-light)' }}>
                ↺ New idea
              </button>
            </div>
            <div className="text-xs px-3 py-1 rounded-full inline-flex mb-4 relative z-10"
              style={{ background: 'rgba(201,169,110,0.1)', border: '1px solid rgba(201,169,110,0.2)', color: 'var(--gold)' }}>
              {todayPhase ? PHASE_LABELS[todayPhase] : '🌙 No phase logged today'}
            </div>
            {sparkLoading ? (
              <p className="font-serif text-2xl opacity-40 italic relative z-10" style={{ color: 'var(--gold-light)' }}>Sparking an idea...</p>
            ) : (
              <>
                <p className="font-serif text-2xl md:text-3xl leading-snug mb-3 relative z-10" style={{ color: 'var(--gold-light)' }}
                  dangerouslySetInnerHTML={{ __html: spark?.idea || '' }} />
                <p className="text-sm leading-relaxed relative z-10 opacity-60" style={{ color: 'var(--gold-light)' }}>{spark?.why}</p>
              </>
            )}
            <div className="flex gap-3 mt-5 flex-wrap relative z-10">
              {['✦ How to pull this off', '↺ Different idea'].map((label, i) => (
                <button key={label} onClick={() => i === 0 ? (setView('chat'), setChatInput(`How do I pull off today's spark idea for her?`)) : fetchSpark(true)}
                  className="text-xs px-4 py-2 rounded-full border transition-all"
                  style={{ background: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)', color: 'rgba(232,212,168,0.6)' }}>
                  {label}
                </button>
              ))}
            </div>
          </div></G>

          {/* SECTION CARDS */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
            {[
              { name: 'wishlist' as PanelName, num: '01', icon: '🎁', title: 'Her Wishlist', desc: 'Screenshot-powered gift intelligence' },
              { name: 'personality' as PanelName, num: '02', icon: '🧠', title: 'How She Thinks', desc: 'INTJ, data-driven, deeply feeling' },
              { name: 'conflict' as PanelName, num: '03', icon: '🕊️', title: 'Conflict Guide', desc: 'Read this before every hard conversation' },
              { name: 'cycle' as PanelName, num: '04', icon: '🌙', title: 'Her Cycle', desc: 'Phase-by-phase playbook for you' },
              { name: 'dates' as PanelName, num: '05', icon: '💌', title: 'Date Ideas', desc: 'Curated to her exact vibe' },
              { name: 'travel' as PanelName, num: '06', icon: '✈️', title: 'Dream Trips', desc: 'Wine country, resorts & bucket list' },
            ].map(card => (
              <G key={card.name} delay={100}>
                <div onClick={() => handlePanelOpen(card.name)}
                  className={`bg-card border rounded-2xl p-6 cursor-pointer transition-all relative overflow-hidden group ${openPanel === card.name ? 'border-gold shadow-md' : 'border-border hover:-translate-y-1 hover:shadow-lg'}`}
                  style={openPanel === card.name ? { borderColor: 'var(--gold)', boxShadow: '0 0 0 1px rgba(201,169,110,0.2)' } : {}}>
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 transition-transform scale-x-0 group-hover:scale-x-100 origin-left"
                    style={{ background: 'linear-gradient(90deg, var(--gold), var(--accent))' }} />
                  <div className="text-xs tracking-widest opacity-50 mb-3" style={{ color: 'var(--gold)' }}>{card.num}</div>
                  <div className="text-3xl mb-3">{card.icon}</div>
                  <div className="font-serif text-xl text-ink mb-1">{card.title}</div>
                  <div className="text-xs text-muted font-light leading-relaxed">{card.desc}</div>
                </div>
              </G>
            ))}
          </div>

          {/* ── PANELS ─────────────────────────────────────────────── */}
          {openPanel && (
            <div className="bg-card border border-border rounded-3xl p-8 md:p-10 mb-8 animate-fade-up">
              <div className="flex items-start justify-between mb-8 pb-6 border-b border-border">
                <h2 className="font-serif text-4xl font-normal text-ink">
                  {openPanel === 'wishlist' && <>Her <em className="italic" style={{ color: 'var(--gold)' }}>Wishlist</em></>}
                  {openPanel === 'personality' && <>How She <em className="italic" style={{ color: 'var(--gold)' }}>Thinks</em></>}
                  {openPanel === 'conflict' && <>The <em className="italic" style={{ color: 'var(--gold)' }}>Conflict</em> Guide</>}
                  {openPanel === 'cycle' && <>Her <em className="italic" style={{ color: 'var(--gold)' }}>Cycle</em></>}
                  {openPanel === 'dates' && <>Date <em className="italic" style={{ color: 'var(--gold)' }}>Ideas</em></>}
                  {openPanel === 'travel' && <>Dream <em className="italic" style={{ color: 'var(--gold)' }}>Trips</em></>}
                </h2>
                <button onClick={() => setOpenPanel(null)}
                  className="w-10 h-10 rounded-full border border-border flex items-center justify-center text-xl text-muted hover:bg-warm hover:border-gold transition-all shrink-0 mt-1">×</button>
              </div>

              {/* AI Recommendation Block */}
              {openPanel !== 'conflict' && (
                <div className="rounded-2xl p-6 mb-8 border"
                  style={{ background: 'linear-gradient(135deg, rgba(201,169,110,0.07), rgba(212,133,106,0.04))', borderColor: 'rgba(201,169,110,0.2)' }}>
                  <p className="text-xs tracking-widest uppercase mb-3 flex items-center gap-2" style={{ color: 'var(--gold)' }}>
                    <span>✦</span>
                    {openPanel === 'wishlist' && 'AI Gift Intelligence'}
                    {openPanel === 'personality' && 'AI Personality Deep Dive'}
                    {openPanel === 'cycle' && 'Phase Playbook — what to do right now'}
                    {openPanel === 'dates' && 'AI Date Curator'}
                    {openPanel === 'travel' && 'AI Travel Curator'}
                  </p>
                  {aiLoading[openPanel] ? (
                    <p className="text-sm italic text-muted">Thinking...</p>
                  ) : (
                    <p className="text-sm text-ink leading-relaxed font-light"
                      dangerouslySetInnerHTML={{ __html: aiContent[openPanel] || '<span class="text-muted italic">Loading...</span>' }} />
                  )}
                  <button onClick={() => handlePanelOpen(openPanel)}
                    className="mt-4 text-xs px-4 py-2 rounded-full border border-border text-muted hover:border-gold hover:text-ink transition-all">
                    ↺ Refresh
                  </button>
                </div>
              )}

              {/* WISHLIST PANEL */}
              {openPanel === 'wishlist' && (<>
                <label className="block border-2 border-dashed border-border rounded-2xl p-8 text-center cursor-pointer hover:border-gold bg-warm transition-all mb-6">
                  <input type="file" accept="image/*" onChange={handleScreenshot} className="hidden" />
                  <div className="text-3xl mb-2">📸</div>
                  <p className="text-sm text-muted">{screenshotLoading ? 'Analyzing...' : 'Drop a screenshot of something you want'}</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--gold-dim)' }}>Upload to add to wishlist automatically</p>
                </label>
                {screenshotResult && (
                  <div className="rounded-xl p-4 mb-6 text-sm text-ink leading-relaxed border"
                    style={{ background: 'rgba(201,169,110,0.07)', borderColor: 'rgba(201,169,110,0.2)' }}
                    dangerouslySetInnerHTML={{ __html: screenshotResult }} />
                )}
                {/* Screenshot gallery */}
                {wishlist.filter(w => w.image_url).length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                    {wishlist.filter(w => w.image_url).map(w => (
                      <div key={w.id} className="relative rounded-xl overflow-hidden border border-border">
                        <img src={w.image_url!} alt={w.name} className="w-full h-32 object-cover" />
                        <div className="p-2 bg-warm">
                          <p className="text-xs font-medium text-ink truncate">{w.name}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="h-px bg-border mb-6" />
                <p className="text-xs tracking-widest uppercase mb-3" style={{ color: 'var(--gold-dim)' }}>Current Wishlist</p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {wishlist.map(item => (
                    <span key={item.id} className="flex items-center gap-2 bg-warm border border-border rounded-full px-4 py-2 text-sm text-ink">
                      {item.name}
                      <button onClick={() => removeWishlistItem(item.id)} className="text-accent opacity-60 hover:opacity-100 text-base">×</button>
                    </span>
                  ))}
                </div>
                <form onSubmit={addWishlistItem} className="flex gap-3">
                  <input name="name" className="flex-1 bg-warm border border-border rounded-xl px-4 py-3 text-sm text-ink outline-none focus:border-gold transition-colors" placeholder="Add item..." />
                  <button className="bg-ink text-xs px-5 py-3 rounded-xl transition-colors hover:bg-gold-dim" style={{ color: 'var(--gold-light)' }}>+ Add</button>
                </form>
              </>)}

              {/* PERSONALITY PANEL */}
              {openPanel === 'personality' && (<>
                <div className="flex flex-wrap gap-2">
                  {personality.length === 0 ? (
                    ['INTJ — strategic & analytical','Love language: Acts of Service + Quality Time','Needs time to convert emotion to words','Notices every small gesture','Engineering brain + deep feeling heart'].map(t => (
                      <span key={t} className="bg-warm border border-border rounded-full px-4 py-2 text-sm text-ink">{t}</span>
                    ))
                  ) : personality.map(p => (
                    <span key={p.id} className="bg-warm border border-border rounded-full px-4 py-2 text-sm text-ink">{p.trait}</span>
                  ))}
                </div>
              </>)}

              {/* CONFLICT PANEL */}
              {openPanel === 'conflict' && (<>
                <div className="rounded-xl p-6 mb-8 border" style={{ background: 'linear-gradient(135deg, rgba(201,169,110,0.07), rgba(212,133,106,0.04))', borderColor: 'rgba(201,169,110,0.2)' }}>
                  <p className="text-xs tracking-widest uppercase mb-3" style={{ color: 'var(--gold)' }}>✦ AI Conflict Playbook</p>
                  {aiLoading.conflict ? <p className="text-sm italic text-muted">Loading...</p> : (
                    <p className="text-sm text-ink leading-relaxed font-light" dangerouslySetInnerHTML={{ __html: aiContent.conflict || '<span class="text-muted italic">Loading...</span>' }} />
                  )}
                </div>
                <p className="text-xs tracking-widest uppercase mb-3" style={{ color: 'var(--gold-dim)' }}>What Helps ✓</p>
                {[
                  { title: 'Validate before defending', body: '"I understand why you feel that way" — before any explanation. Skipping this shuts her down.' },
                  { title: 'Give her 30–60 min first', body: 'She needs to convert emotion into language. Don\'t push too early.' },
                  { title: 'Come with a plan, not just sorry', body: 'Accountability + "here\'s what I\'ll do differently" lands far better than emotional language alone.' },
                ].map(item => (
                  <div key={item.title} className="border-l-4 rounded-r-xl p-4 mb-3" style={{ borderColor: 'var(--sage)', background: 'rgba(138,173,148,0.08)' }}>
                    <p className="font-medium text-sm text-ink mb-1">{item.title}</p>
                    <p className="text-sm text-muted font-light leading-relaxed">{item.body}</p>
                  </div>
                ))}
                <p className="text-xs tracking-widest uppercase mt-6 mb-3" style={{ color: 'var(--gold-dim)' }}>What Makes It Worse ✗</p>
                {[
                  { title: 'Defensiveness without ownership', body: 'She goes cold — not explosive. Once cold, she\'s evaluating the relationship, not the argument.' },
                  { title: '"You\'re overthinking this"', body: 'Her analysis IS her emotional processing. Dismissing it is dismissing her.' },
                  { title: 'Repeated patterns without change', body: 'She loses patience with incompetence more than mistakes. Growth is non-negotiable.' },
                ].map(item => (
                  <div key={item.title} className="border-l-4 rounded-r-xl p-4 mb-3" style={{ borderColor: 'var(--accent)', background: 'rgba(212,133,106,0.07)' }}>
                    <p className="font-medium text-sm text-ink mb-1">{item.title}</p>
                    <p className="text-sm text-muted font-light leading-relaxed">{item.body}</p>
                  </div>
                ))}
              </>)}

              {/* CYCLE PANEL */}
              {openPanel === 'cycle' && (<>
                <div className={`rounded-xl p-4 mb-6 flex items-center gap-3 text-sm ${todayPhase ? (todayPhase === 'period' ? 'bg-blush/30 border border-accent/30' : todayPhase === 'fertile' ? 'bg-green-50 border border-green-300' : 'bg-purple-50 border border-purple-300') : 'bg-warm border border-border text-muted'}`}>
                  <span className="text-2xl">{todayPhase === 'period' ? '🌹' : todayPhase === 'fertile' ? '🌿' : todayPhase === 'pms' ? '🌙' : '🌙'}</span>
                  <span>{todayPhase ? PHASE_LABELS[todayPhase] + ' — see playbook above' : 'Log her cycle to see what she needs today'}</span>
                </div>
                {/* Calendar */}
                <div className="mb-6">
                  <p className="font-serif text-lg text-ink mb-3">{format(new Date(), 'MMMM yyyy')}</p>
                  <div className="grid grid-cols-7 gap-1 mb-1">
                    {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => (
                      <div key={d} className="text-center text-xs text-muted uppercase tracking-wide py-1">{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {Array(firstDay).fill(null).map((_, i) => <div key={`e${i}`} />)}
                    {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                      const dateStr = format(new Date(now.getFullYear(), now.getMonth(), day), 'yyyy-MM-dd')
                      const dayData = cycleDays.find(d => d.date === dateStr)
                      const phase = dayData?.phase
                      return (
                        <button key={day} onClick={() => toggleCycleDay(dateStr, phase)}
                          className={`aspect-square rounded-lg border text-xs font-medium transition-all ${phase ? PHASE_COLORS[phase] : 'bg-warm border-border text-muted hover:bg-blush/30'} ${day === todayNum ? 'outline outline-2 outline-offset-2' : ''}`}
                          style={day === todayNum ? { outlineColor: 'var(--gold)' } : {}}>
                          {day}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <div className="flex gap-4 flex-wrap mb-8 text-xs text-muted">
                  {[['var(--blush)', 'var(--accent)', 'Period'], ['rgba(138,173,148,0.5)', 'var(--sage)', 'Fertile'], ['rgba(180,160,200,0.4)', '#c4a8e0', 'PMS']].map(([bg, border, label]) => (
                    <div key={label} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full border" style={{ background: bg, borderColor: border }} />
                      {label}
                    </div>
                  ))}
                </div>
                {/* Cravings by phase */}
                <p className="text-xs tracking-widest uppercase mb-4" style={{ color: 'var(--gold-dim)' }}>Cravings & needs — by phase</p>
                {(['period', 'fertile', 'pms'] as Phase[]).map(phase => (
                  <div key={phase} className="border border-border rounded-2xl p-5 mb-3 bg-cream">
                    <p className="font-serif text-base text-ink mb-4">
                      {phase === 'period' ? '🌹 Period — comfort mode' : phase === 'fertile' ? '🌿 Fertile — high energy' : '🌙 PMS — low battery'}
                    </p>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {cravings.filter(c => c.phase === phase).map(c => (
                        <span key={c.id} className="flex items-center gap-2 bg-warm border border-border rounded-full px-3 py-1.5 text-xs text-ink">
                          {c.item}
                          <button onClick={() => removeCraving(c.id)} className="text-accent opacity-60 hover:opacity-100">×</button>
                        </span>
                      ))}
                    </div>
                    <form onSubmit={(e) => addCraving(phase, e)} className="flex gap-2">
                      <input name="item" className="flex-1 bg-warm border border-border rounded-xl px-3 py-2 text-xs text-ink outline-none focus:border-gold transition-colors" placeholder="Add craving..." />
                      <button className="bg-ink text-xs px-4 py-2 rounded-xl" style={{ color: 'var(--gold-light)' }}>+ Add</button>
                    </form>
                  </div>
                ))}
              </>)}

              {/* DATES PANEL */}
              {openPanel === 'dates' && (<>
                <div className="flex flex-wrap gap-2 mb-6">
                  {dateIdeas.map(d => (
                    <span key={d.id} className="flex items-center gap-2 bg-warm border border-border rounded-full px-4 py-2 text-sm text-ink">
                      {d.idea}
                      <button onClick={() => removeDateIdea(d.id)} className="text-accent opacity-60 hover:opacity-100 text-base">×</button>
                    </span>
                  ))}
                </div>
                <form onSubmit={addDateIdea} className="flex gap-3">
                  <input name="idea" className="flex-1 bg-warm border border-border rounded-xl px-4 py-3 text-sm text-ink outline-none focus:border-gold transition-colors" placeholder="Add a date idea..." />
                  <button className="bg-ink text-xs px-5 py-3 rounded-xl" style={{ color: 'var(--gold-light)' }}>+ Add</button>
                </form>
              </>)}

              {/* TRAVEL PANEL */}
              {openPanel === 'travel' && (<>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                  {travel.map(t => (
                    <div key={t.id} className="bg-warm border border-border rounded-2xl p-5 relative">
                      <div className="absolute top-4 right-4 text-2xl opacity-30">{t.emoji}</div>
                      <p className="font-serif text-lg text-ink mb-1">{t.name}</p>
                      <p className="text-xs text-muted font-light leading-relaxed pr-8">{t.why}</p>
                      <button onClick={() => removeTravel(t.id)} className="absolute bottom-3 right-4 text-xs text-accent opacity-50 hover:opacity-100">remove</button>
                    </div>
                  ))}
                </div>
                <form onSubmit={addTravel} className="flex gap-3">
                  <input name="name" className="flex-1 bg-warm border border-border rounded-xl px-4 py-3 text-sm text-ink outline-none focus:border-gold transition-colors" placeholder="Add a destination..." />
                  <button className="bg-ink text-xs px-5 py-3 rounded-xl" style={{ color: 'var(--gold-light)' }}>+ Add</button>
                </form>
              </>)}
            </div>
          )}
        </main>
      )}

      {/* CHAT VIEW */}
      {view === 'chat' && (
        <main className="relative z-10 max-w-2xl mx-auto px-4 py-10">
          <div className="text-center mb-8">
            <p className="text-xs tracking-widest uppercase mb-3" style={{ color: 'var(--gold)' }}>powered by real info about her</p>
            <h1 className="font-serif text-4xl md:text-5xl font-normal text-ink mb-3">Ask <em className="italic" style={{ color: 'var(--gold)' }}>anything</em></h1>
            <p className="text-sm text-muted font-light">Her AI knows her wishlist, cycle, conflict style, dream dates, and more.</p>
          </div>

          <div className="bg-card border border-border rounded-3xl overflow-hidden">
            {/* Chat header */}
            <div className="flex items-center gap-4 px-7 py-5 border-b border-border" style={{ background: 'linear-gradient(135deg, #1e1510, #2d1a0e)' }}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-lg shrink-0" style={{ background: 'linear-gradient(135deg, var(--gold), var(--accent))' }}>🌸</div>
              <div>
                <p className="font-serif text-lg" style={{ color: 'var(--gold-light)' }}>Her AI Guide</p>
                <p className="text-xs opacity-50" style={{ color: 'var(--gold-light)' }}>Always here · Knows her deeply</p>
              </div>
              <div className="ml-auto text-xs px-3 py-1 rounded-full" style={{ background: 'rgba(201,169,110,0.12)', border: '1px solid rgba(201,169,110,0.25)', color: 'var(--gold-light)' }}>✦ AI-Powered</div>
            </div>

            {/* Messages */}
            <div className="h-96 overflow-y-auto p-7 flex flex-col gap-5">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`max-w-[78%] ${msg.role === 'user' ? 'self-end' : 'self-start'}`}>
                  <div className={`px-5 py-3.5 rounded-2xl text-sm leading-relaxed font-light ${msg.role === 'user' ? 'text-gold-light rounded-br-sm' : 'bg-warm border border-border text-ink rounded-bl-sm'}`}
                    style={msg.role === 'user' ? { background: 'var(--ink)', color: 'var(--gold-light)', borderBottomRightRadius: '4px' } : {}}
                    dangerouslySetInnerHTML={{ __html: msg.content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>') }} />
                </div>
              ))}
              {chatLoading && (
                <div className="self-start">
                  <div className="bg-warm border border-border rounded-2xl rounded-bl-sm px-5 py-4 flex gap-1.5">
                    {[0,1,2].map(i => <div key={i} className="w-1.5 h-1.5 rounded-full animate-bob" style={{ background: 'var(--gold)', animationDelay: `${i*0.2}s` }} />)}
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Suggestion pills */}
            <div className="flex flex-wrap gap-2 px-6 py-4 border-t border-border">
              {['🎁 Gift idea?', '🌙 Her cycle today?', '💌 Plan a date', '🕊️ We argued...', '✈️ Trip ideas?'].map(pill => (
                <button key={pill} onClick={() => { setChatInput(pill.slice(2).trim()); }}
                  className="bg-warm border border-border rounded-2xl px-3 py-1.5 text-xs text-ink hover:bg-gold-light hover:border-gold transition-all"
                  style={{}}>{pill}</button>
              ))}
            </div>

            {/* Input */}
            <div className="flex gap-3 px-5 pb-5">
              <input value={chatInput} onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendChat()}
                className="flex-1 bg-warm border border-border rounded-full px-5 py-3 text-sm text-ink outline-none focus:border-gold transition-colors"
                placeholder="Ask anything about her..." />
              <button onClick={sendChat}
                className="w-11 h-11 rounded-full flex items-center justify-center text-white text-sm shrink-0 transition-all hover:scale-105"
                style={{ background: 'linear-gradient(135deg, var(--gold), var(--accent))' }}>➤</button>
            </div>
          </div>
        </main>
      )}
    </div>
  )
}
