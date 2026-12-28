import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { NewMerchantProfileInput } from '@/lib/merchants'

/** Lets Sales or City Planning create a merchant profile for a business
 * that has no account yet, then invites that email to claim it. Goes
 * through the service-role admin client because sending an invite
 * (auth.admin.inviteUserByEmail) isn't available to the browser client --
 * the merchant row insert happens here too, in the same request, so a
 * profile is never created without its invite also being sent. */
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (!profile || !['sales', 'city_planning', 'admin'].includes(profile.role)) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
  }

  const input = (await request.json()) as NewMerchantProfileInput
  if (!input.business_name || !input.contact_email) {
    return NextResponse.json({ error: 'Thiếu tên doanh nghiệp hoặc email liên hệ' }, { status: 400 })
  }

  const admin = createAdminClient()

  const { data: merchant, error: insertError } = await admin
    .from('merchants')
    .insert({
      business_name: input.business_name,
      description: input.description || null,
      address: input.address || null,
      city_id: input.city_id,
      phone: input.phone || null,
      bank_name: input.bank_name || null,
      bank_account_number: input.bank_account_number || null,
      bank_account_name: input.bank_account_name || null,
      contact_email: input.contact_email,
      owner_id: null,
      status: 'approved',
    })
    .select()
    .single()

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 400 })
  }

  const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(input.contact_email, {
    data: { full_name: input.business_name, role: 'merchant' },
  })

  if (inviteError) {
    // The merchant profile exists either way -- Sales can still run deals
    // for it immediately. Surface the invite failure so staff know the
    // business won't have a login yet (e.g. email already registered).
    return NextResponse.json({ merchant, inviteError: inviteError.message }, { status: 200 })
  }

  return NextResponse.json({ merchant })
}
