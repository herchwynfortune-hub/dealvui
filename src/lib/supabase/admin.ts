import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

/** Service-role client that bypasses RLS. `server-only` guards against this
 * ever landing in a client bundle. Use ONLY for the VNPay IPN handler (which
 * has no user session to act under) and admin mutations that must see
 * across every row regardless of ownership.
 *
 * Env vars are checked lazily here rather than at module load, since
 * Next.js evaluates route modules at build time to collect metadata -- a
 * module-level throw would break `next build` before real credentials
 * exist. */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  }

  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
