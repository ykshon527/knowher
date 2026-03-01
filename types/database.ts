export type Phase = 'period' | 'fertile' | 'pms'

export interface WishlistItem {
  id: string
  name: string
  notes?: string
  image_url?: string
  image_thumb?: string
  detected_by_ai: boolean
  created_at: string
  updated_at: string
}

export interface CycleDay {
  id: string
  date: string      // ISO date string YYYY-MM-DD
  phase: Phase
  notes?: string
  created_at: string
}

export interface Craving {
  id: string
  phase: Phase
  item: string
  created_at: string
}

export interface DateIdea {
  id: string
  idea: string
  category?: string
  done: boolean
  done_at?: string
  created_at: string
}

export interface TravelDestination {
  id: string
  name: string
  why?: string
  emoji: string
  visited: boolean
  visited_at?: string
  created_at: string
}

export interface SparkCache {
  id: string
  date: string
  idea_html: string
  why?: string
  created_at: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export interface PersonalityTrait {
  id: string
  trait: string
  category?: string
  created_at: string
}

export interface ConflictNote {
  id: string
  type: 'helps' | 'hurts'
  note: string
  created_at: string
}

// Supabase DB type shape (simplified)
export interface Database {
  public: {
    Tables: {
      wishlist_items: { Row: WishlistItem; Insert: Omit<WishlistItem, 'id' | 'created_at' | 'updated_at'>; Update: Partial<WishlistItem> }
      cycle_days: { Row: CycleDay; Insert: Omit<CycleDay, 'id' | 'created_at'>; Update: Partial<CycleDay> }
      cravings: { Row: Craving; Insert: Omit<Craving, 'id' | 'created_at'>; Update: Partial<Craving> }
      date_ideas: { Row: DateIdea; Insert: Omit<DateIdea, 'id' | 'created_at'>; Update: Partial<DateIdea> }
      travel_destinations: { Row: TravelDestination; Insert: Omit<TravelDestination, 'id' | 'created_at'>; Update: Partial<TravelDestination> }
      spark_cache: { Row: SparkCache; Insert: Omit<SparkCache, 'id' | 'created_at'>; Update: Partial<SparkCache> }
      chat_messages: { Row: ChatMessage; Insert: Omit<ChatMessage, 'id' | 'created_at'>; Update: Partial<ChatMessage> }
      personality_traits: { Row: PersonalityTrait; Insert: Omit<PersonalityTrait, 'id' | 'created_at'>; Update: Partial<PersonalityTrait> }
      conflict_notes: { Row: ConflictNote; Insert: Omit<ConflictNote, 'id' | 'created_at'>; Update: Partial<ConflictNote> }
    }
  }
}
