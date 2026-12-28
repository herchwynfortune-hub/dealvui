import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

/** Runs once daily (17:00 UTC = 00:00 Asia/Ho_Chi_Minh, see vercel.json),
 * flipping every deal scheduled for today to active. Idempotent --
 * publish_scheduled_deals() only ever matches rows still 'scheduled', so a
 * manual re-trigger (e.g. from the Vercel dashboard) is always safe. */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admin = createAdminClient()
  const { data: publishedIds, error } = await admin.rpc('publish_scheduled_deals')

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // TODO: trigger a "deal went live" customer email here once an email
  // provider is wired up -- deal_publish_events already has a row per
  // publishedId with email_sent=false, ready for that worker to query.
  console.log(`Published ${publishedIds?.length ?? 0} deal(s):`, publishedIds)

  return NextResponse.json({ published: publishedIds ?? [] })
}
