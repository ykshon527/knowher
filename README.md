# Know Her 🌸

> A private, AI-powered love guide — made by her, for you.

## Tech Stack
- **Next.js 14** (App Router)
- **Supabase** (Postgres DB + Storage for screenshots)
- **Tailwind CSS**
- **Anthropic API** (Claude for AI recommendations + chat)
- **Stripe** (ready for wishlist gift purchasing)
- **PWA** (add to home screen on mobile)

---

## Setup in 15 minutes

### 1. Clone & install
```bash
git clone <your-repo>
cd knowher
npm install
```

### 2. Create a Supabase project
1. Go to [supabase.com](https://supabase.com) → New project
2. Go to **SQL Editor** → paste and run `supabase/migrations/001_initial.sql`
3. Go to **Storage** → New bucket → name it `screenshots` → set to **Public**
4. Go to **Settings → API** → copy your Project URL and anon key

### 3. Set up environment variables
```bash
cp .env.local.example .env.local
```
Fill in:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # Settings → API
ANTHROPIC_API_KEY=your-key-from-console.anthropic.com
APP_PASSCODE=something-only-you-two-know           # e.g. "matcha2027"
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Run locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

---

## Deploy to Vercel (free)
1. Push to GitHub
2. Go to [vercel.com](https://vercel.com) → Import project
3. Add all environment variables in Vercel dashboard
4. Change `NEXT_PUBLIC_APP_URL` to your Vercel URL
5. Deploy → share the URL with your boyfriend

### PWA (Add to Home Screen)
1. Add the app icons to `/public/icons/` — you need `icon-192.png` and `icon-512.png`
2. Use [favicon.io](https://favicon.io) to generate them (use a 🌸 emoji)
3. On iOS: Safari → Share → Add to Home Screen
4. On Android: Chrome menu → Add to Home Screen

---

## Updating her profile
All AI prompts are generated from one file: `lib/her-profile.ts`

To update anything about her personality, lifestyle, conflict style, etc — just edit that file and redeploy.

---

## Adding Stripe (for gift purchasing on wishlist)
Coming next — the wishlist items will have a "Buy for her" button powered by Stripe Checkout.
