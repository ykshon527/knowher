import { supabaseAdmin } from '@/lib/supabase'
import DashboardClient from '@/components/DashboardClient'
import { format } from 'date-fns'

export const revalidate = 0 // Always fresh

export default async function HomePage() {
  const admin = supabaseAdmin()
  const today = format(new Date(), 'yyyy-MM-dd')

  // Fetch all data in parallel
  const [
    { data: wishlist },
    { data: cycleDays },
    { data: cravings },
    { data: dateIdeas },
    { data: travel },
    { data: personality },
    { data: conflict },
    { data: sparkCache },
  ] = await Promise.all([
    admin.from('wishlist_items').select('*').order('created_at', { ascending: false }),
    admin.from('cycle_days').select('*').order('date'),
    admin.from('cravings').select('*').order('phase'),
    admin.from('date_ideas').select('*').order('created_at', { ascending: false }),
    admin.from('travel_destinations').select('*').order('created_at'),
    admin.from('personality_traits').select('*').order('created_at'),
    admin.from('conflict_notes').select('*').order('type'),
    admin.from('spark_cache').select('*').eq('date', today).single(),
  ])

  return (
    <DashboardClient
      initialData={{
        wishlist: wishlist || [],
        cycleDays: cycleDays || [],
        cravings: cravings || [],
        dateIdeas: dateIdeas || [],
        travel: travel || [],
        personality: personality || [],
        conflict: conflict || [],
        sparkCache: sparkCache || null,
      }}
    />
  )
}
