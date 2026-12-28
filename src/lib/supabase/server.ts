import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'

/** Per-request client bound to the current user's session cookies. Use in
 * Server Components, Server Actions, and Route Handlers acting on behalf of
 * the signed-in user. RLS applies normally.
 *
 * Env vars are checked lazily here rather than at module load, since
 * Next.js evaluates route modules at build time to collect metadata -- a
 * module-level throw would break `next build` before real credentials
 * exist. */
export async function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY')
  }

  const cookieStore = await cookies()

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // Called from a Server Component without a response to attach
          // to -- middleware refreshes the session on the next request.
        }
      },
    },
  })
}
