-- ============================================================
-- knowher — full database schema
-- Run this in your Supabase SQL editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ── WISHLIST ─────────────────────────────────────────────────────────────
create table if not exists wishlist_items (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  notes text,
  image_url text,        -- Supabase Storage URL for screenshot
  image_thumb text,      -- base64 thumbnail for fast load
  detected_by_ai boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ── PERSONALITY TRAITS ───────────────────────────────────────────────────
create table if not exists personality_traits (
  id uuid primary key default uuid_generate_v4(),
  trait text not null,
  category text,         -- e.g. 'mbti', 'values', 'communication'
  created_at timestamptz default now()
);

-- ── CONFLICT NOTES ───────────────────────────────────────────────────────
create table if not exists conflict_notes (
  id uuid primary key default uuid_generate_v4(),
  type text not null check (type in ('helps', 'hurts')),
  note text not null,
  created_at timestamptz default now()
);

-- ── CYCLE DAYS ───────────────────────────────────────────────────────────
create table if not exists cycle_days (
  id uuid primary key default uuid_generate_v4(),
  date date not null unique,
  phase text not null check (phase in ('period', 'fertile', 'pms')),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ── CRAVINGS ─────────────────────────────────────────────────────────────
create table if not exists cravings (
  id uuid primary key default uuid_generate_v4(),
  phase text not null check (phase in ('period', 'fertile', 'pms')),
  item text not null,
  created_at timestamptz default now()
);

-- ── DATE IDEAS ───────────────────────────────────────────────────────────
create table if not exists date_ideas (
  id uuid primary key default uuid_generate_v4(),
  idea text not null,
  category text,         -- e.g. 'outdoor', 'food', 'cozy', 'adventure'
  done boolean default false,
  done_at timestamptz,
  created_at timestamptz default now()
);

-- ── TRAVEL DESTINATIONS ──────────────────────────────────────────────────
create table if not exists travel_destinations (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  why text,
  emoji text default '📍',
  visited boolean default false,
  visited_at timestamptz,
  created_at timestamptz default now()
);

-- ── DAILY SPARK CACHE ────────────────────────────────────────────────────
create table if not exists spark_cache (
  id uuid primary key default uuid_generate_v4(),
  date date not null unique,
  idea_html text not null,
  why text,
  created_at timestamptz default now()
);

-- ── CHAT MESSAGES (optional history) ─────────────────────────────────────
create table if not exists chat_messages (
  id uuid primary key default uuid_generate_v4(),
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz default now()
);

-- ── SEED DEFAULT DATA ────────────────────────────────────────────────────
insert into wishlist_items (name, detected_by_ai) values
  ('Holika Holika gel tail liner', false),
  ('Lululemon or Set Active workout set', false),
  ('Diamond earrings', false),
  ('Rhode lip liner in Lift & Twist', false),
  ('Rhode blush in Teddy', false),
  ('Goyard or Chanel card holder', false),
  ('Leather gloves', false),
  ('Penhaligon Artemisia perfume', false)
on conflict do nothing;

insert into cravings (phase, item) values
  ('period', 'dark chocolate'),
  ('period', 'Korean soup'),
  ('period', 'ramen'),
  ('period', 'heating pad'),
  ('fertile', 'sushi'),
  ('fertile', 'seafood'),
  ('fertile', 'new restaurants'),
  ('fertile', 'beach walk'),
  ('pms', 'salty snacks'),
  ('pms', 'pasta'),
  ('pms', 'cozy nights in'),
  ('pms', 'extra patience')
on conflict do nothing;

insert into date_ideas (idea, category) values
  ('Sunset dinner at a rooftop in DC', 'food'),
  ('Morning matcha + farmers market', 'cozy'),
  ('Seafood dinner at a new spot', 'food'),
  ('Sunset hike + dirty martinis after', 'outdoor'),
  ('Museum morning + lunch out', 'culture'),
  ('Private pilates class together', 'active'),
  ('Beach walk + Erewhon run', 'outdoor')
on conflict do nothing;

insert into travel_destinations (name, why, emoji) values
  ('Tuscany, Italy', 'Wine country, rolling hills, incredible food — she already loves it', '🍷'),
  ('French Wine Country (Bordeaux/Burgundy)', 'Her dream — top wineries, fine dining, romantic atmosphere', '🇫🇷'),
  ('Mallorca, Spain', 'Resort vibes, Mediterranean food, beach clubs and nightlife', '🌊'),
  ('St. Barths', 'Luxury Caribbean resort, beautiful beaches, chic nightlife', '☀️'),
  ('Turks & Caicos', 'Crystal water, good food, resort escape', '🏝️'),
  ('Bali, Indonesia', 'Tropical, spiritual, great food scene and sunsets', '🌺'),
  ('Champagne Region, France', 'Cellar tours, sparkling wine, gorgeous French countryside', '🥂'),
  ('Douro Valley, Portugal', 'Stunning wine terraces, excellent seafood, emerging food scene', '🍇')
on conflict do nothing;

-- ── ROW LEVEL SECURITY ────────────────────────────────────────────────────
-- Since this is a private couples app with passcode auth (not per-user),
-- we allow all operations from authenticated service role.
-- For production, scope to specific user IDs if you add Supabase Auth.

alter table wishlist_items enable row level security;
alter table personality_traits enable row level security;
alter table conflict_notes enable row level security;
alter table cycle_days enable row level security;
alter table cravings enable row level security;
alter table date_ideas enable row level security;
alter table travel_destinations enable row level security;
alter table spark_cache enable row level security;
alter table chat_messages enable row level security;

-- Allow all for now (private app — add proper auth policies later)
create policy "allow_all_wishlist" on wishlist_items for all using (true) with check (true);
create policy "allow_all_personality" on personality_traits for all using (true) with check (true);
create policy "allow_all_conflict" on conflict_notes for all using (true) with check (true);
create policy "allow_all_cycle" on cycle_days for all using (true) with check (true);
create policy "allow_all_cravings" on cravings for all using (true) with check (true);
create policy "allow_all_dates" on date_ideas for all using (true) with check (true);
create policy "allow_all_travel" on travel_destinations for all using (true) with check (true);
create policy "allow_all_spark" on spark_cache for all using (true) with check (true);
create policy "allow_all_chat" on chat_messages for all using (true) with check (true);

-- ── STORAGE BUCKET FOR SCREENSHOTS ───────────────────────────────────────
-- Run this separately in Supabase Storage settings or via SQL:
-- insert into storage.buckets (id, name, public) values ('screenshots', 'screenshots', true);
