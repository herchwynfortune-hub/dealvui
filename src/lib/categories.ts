import type { SupabaseClient } from '@supabase/supabase-js'
import type { Category } from '@/lib/types'

export async function listCategories(supabase: SupabaseClient): Promise<Category[]> {
  const { data, error } = await supabase.from('categories').select('*').order('name')
  if (error) throw error
  return data
}
