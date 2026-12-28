import { createBrowserClient } from '@supabase/ssr'

// Checked lazily, inside createClient(), rather than at module load: Next.js
// evaluates route modules at build time to collect metadata, and a
// module-level throw would break `next build` whenever real credentials
// aren't configured yet (e.g. before the Supabase project exists).
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY')
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}
