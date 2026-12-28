import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createPendingOrder } from '@/lib/orders'
import { buildPaymentUrl } from '@/lib/vnpay'
import type { CartItem } from '@/lib/types'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  }

  const body = (await request.json()) as { items: CartItem[] }
  if (!body.items?.length) {
    return NextResponse.json({ error: 'Cart is empty' }, { status: 400 })
  }

  const { order } = await createPendingOrder(supabase, user.id, body.items)

  const ipAddr =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || '127.0.0.1'

  const paymentUrl = buildPaymentUrl({
    txnRef: order.vnp_txn_ref,
    amountVnd: order.total_amount,
    orderInfo: `Thanh toan don hang ${order.id}`,
    ipAddr,
  })

  return NextResponse.json({ orderId: order.id, paymentUrl })
}
