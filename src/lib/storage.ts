import type { SupabaseClient } from '@supabase/supabase-js'

/** Uploads under <uid>/<filename> -- storage.objects RLS only lets a user
 * write inside their own folder (see supabase/migrations/0005_storage.sql). */
export async function uploadDealImage(supabase: SupabaseClient, userId: string, file: File): Promise<string> {
  const path = `${userId}/${Date.now()}-${file.name}`
  const { error } = await supabase.storage.from('deal-images').upload(path, file)
  if (error) throw error
  const { data } = supabase.storage.from('deal-images').getPublicUrl(path)
  return data.publicUrl
}
