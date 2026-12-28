import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/** Lets the (UX-only) /checkout/return page poll for the real order status.
 * Scoped by RLS to the signed-in customer's own orders -- this never
 * confirms a payment itself, it only reads what the VNPay IPN handler has
 * already written. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ txnRef: string }> }) {
  const { txnRef } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

  const { data: order } = await supabase.from('orders').select('id, status').eq('vnp_txn_ref', txnRef).single()
  if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({ status: order.status, orderId: order.id })
}
