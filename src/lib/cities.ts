import type { SupabaseClient } from '@supabase/supabase-js'
import type { City } from '@/lib/types'

export async function listCities(supabase: SupabaseClient): Promise<City[]> {
  const { data, error } = await supabase.from('cities').select('*').order('name')
  if (error) throw error
  return data
}
