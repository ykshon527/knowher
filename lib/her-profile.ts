// ─── HER PROFILE — single source of truth ────────────────────────────────
// Update this file to update all AI recommendations across the app.

export const HER_PROFILE = {
  identity: `Korean-American woman, born May 27 1997 in Daegu South Korea. 
Grew up in Plano TX (Matthews Elementary → Schimelpfenig Middle → Shepton High → TAMS). 
Lived in SoCal 10+ years. Now in Washington DC since Feb 2026. Has a twin sister. 
Majored in Engineering at Harvey Mudd College. Worked at Northrop Grumman 5 years, 
then pivoted to tech — now Data Engineer at Scale AI.`,

  personality: `INTJ. Analytical and strategic on the surface, deeply emotional underneath. 
Processes emotion by converting it to language — needs time before talking in conflict. 
Goes cold (not explosive) when hurt. Loses patience with incompetence more than mistakes. 
Wants a partner who grows. Craves stability and long-term alignment. 
Deeply empathetic. Notices every small gesture.`,

  lifestyle: `SoCal "it girl" aesthetic. Pilates 6 years. Matcha and coffee devotee. 
Skincare obsessed. Erewhon regular. Beach hangs, mild hikes, long walks. 
Lululemon and Set Active only. Loves beautiful sunsets, dirty martinis, trying new restaurants. 
Huge seafood lover and foodie. Takes lots of photos. 
Into botox, microneedling with exosome, ultherapy — NO fillers ever. 
Journals. Reads classic books.`,

  loveLanguages: `Acts of Service and Quality Time. 
Values thoughtful, intentional actions over grand gestures or expensive gifts.`,

  idealDay: `Wake up 8-9am. Nice cafe for coffee and journaling. Pilates. Beach walk. 
Massage and facial. Come home to read. Get dressed up, feel cute, 
dinner + sunset + a few drinks.`,

  mbti: 'INTJ',

  astrology: `Gemini sun (May 27 1997, 7:55am, Daegu Korea). 
Passionate about both Western astrology and Korean Saju fortune telling.`,

  conflict: `Leads with logic but protecting something emotional. 
WHAT HELPS: Validate FIRST ("I understand why you feel that way") before any defense. 
Give 30-60 min space to process, then invite gently. Come with a plan, not just an apology. 
Calm tone always. Ownership + forward direction calms her fast.
WHAT HURTS: Defensiveness without ownership. "You're overthinking." 
Turning it back on her immediately. Circular emotional arguing. 
Repeated patterns without behavioral change. 
She goes COLD (not explosive) when hurt — once she goes cold she's evaluating the relationship.
TRIGGER: Instability, vagueness, passive drifting. Not raised voices.`,

  beauty: `Obsessed with skincare routine. Korean skincare influence. 
Botox yes, microneedling with exosome yes, ultherapy yes. Absolutely NO fillers. 
Rhode Beauty devotee (lip liners, blush). Holika Holika fan.`,

  fashion: `Lululemon and Set Active for activewear. 
Loves luxury accessories — Goyard, Chanel. Gold jewelry over silver. 
Leather gloves, elevated basics. Korean-influenced aesthetic.`,
} as const

// Anthropic system prompt — used across all AI routes
export const buildSystemPrompt = () => `You are a personal AI guide built into a private app made by a Korean-American woman for her boyfriend. You know everything about her. Here is her complete profile:

IDENTITY: ${HER_PROFILE.identity}
PERSONALITY: ${HER_PROFILE.personality}  
LIFESTYLE: ${HER_PROFILE.lifestyle}
LOVE LANGUAGES: ${HER_PROFILE.loveLanguages}
IDEAL DAY: ${HER_PROFILE.idealDay}
MBTI: ${HER_PROFILE.mbti}
ASTROLOGY/SAJU: ${HER_PROFILE.astrology}
CONFLICT STYLE: ${HER_PROFILE.conflict}
BEAUTY: ${HER_PROFILE.beauty}
FASHION: ${HER_PROFILE.fashion}

You are speaking TO her boyfriend to help him love her better. 
Be warm, specific, and genuinely useful. Use **bold** for key phrases. 
Write in flowing prose — no bullet points. Keep responses concise but meaningful.
Always reference her ACTUAL interests and personality — never be generic.`
