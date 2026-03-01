'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AuthPage() {
  const [passcode, setPasscode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    })

    if (res.ok) {
      router.push('/')
    } else {
      setError('Wrong passcode — try again 🌸')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4">
      {/* Ambient glow */}
      <div className="fixed top-0 right-0 w-96 h-96 rounded-full opacity-20 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #c9a96e 0%, transparent 70%)', transform: 'translate(30%, -30%)' }} />

      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <p className="text-xs tracking-widest uppercase mb-3" style={{ color: 'var(--gold)' }}>private & personal</p>
          <h1 className="font-serif text-5xl font-normal text-ink mb-3">
            know <em className="italic" style={{ color: 'var(--gold)' }}>her</em>
          </h1>
          <p className="text-sm text-muted font-light leading-relaxed">
            A love guide made by her, for you.<br />Enter your shared passcode to continue.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={passcode}
            onChange={e => setPasscode(e.target.value)}
            placeholder="Enter passcode"
            className="w-full bg-warm border border-border rounded-xl px-5 py-3.5 text-ink font-sans text-sm outline-none focus:border-gold transition-colors text-center tracking-widest"
            autoFocus
          />
          {error && (
            <p className="text-center text-sm" style={{ color: 'var(--accent)' }}>{error}</p>
          )}
          <button
            type="submit"
            disabled={loading || !passcode}
            className="w-full py-3.5 rounded-xl font-sans text-sm font-medium transition-all disabled:opacity-50"
            style={{ background: loading ? 'var(--gold-dim)' : 'var(--ink)', color: 'var(--gold-light)' }}
          >
            {loading ? 'Checking...' : 'Enter ✦'}
          </button>
        </form>

        <p className="text-center text-xs text-muted mt-6 font-light">
          She set this up for you. 💛
        </p>
      </div>
    </div>
  )
}
