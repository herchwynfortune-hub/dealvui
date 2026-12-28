import { NextResponse, type NextRequest } from 'next/server'
import { verifyIpnSignature } from '@/lib/vnpay'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateVoucherCode } from '@/lib/vouchers'

/** Authoritative payment confirmation. VNPay calls this server-to-server
 * (no user session exists), so it runs entirely on the service-role client.
 * The browser's /checkout/return page is UX only -- it must never be
 * trusted to confirm a payment, since that redirect can be skipped, delayed,
 * or tampered with by the client. */
export async function GET(request: NextRequest) {
  const query = Object.fromEntries(request.nextUrl.searchParams.entries())
  const verified = verifyIpnSignature(query)

  if (!verified.valid) {
    return NextResponse.json({ RspCode: '97', Message: 'Invalid signature' })
  }

  const admin = createAdminClient()

  const { data: order } = await admin.from('orders').select('*').eq('vnp_txn_ref', verified.txnRef).single()
  if (!order) {
    return NextResponse.json({ RspCode: '01', Message: 'Order not found' })
  }

  // VNPay retries IPN delivery until it gets an RspCode: '00' ack -- this
  // keeps a retry of an already-processed order from reprocessing it.
  if (order.status !== 'pending') {
    return NextResponse.json({ RspCode: '02', Message: 'Order already confirmed' })
  }

  if (Math.round(verified.amountVnd) !== Math.round(order.total_amount)) {
    return NextResponse.json({ RspCode: '04', Message: 'Invalid amount' })
  }

  if (verified.responseCode !== '00') {
    await admin
      .from('orders')
      .update({ status: 'failed', vnp_response_code: verified.responseCode })
      .eq('id', order.id)
    return NextResponse.json({ RspCode: '00', Message: 'Confirm Success' })
  }

  const { data: items } = await admin.from('order_items').select('*').eq('order_id', order.id)
  if (!items?.length) {
    return NextResponse.json({ RspCode: '01', Message: 'Order has no items' })
  }

  const voucherRows = items.flatMap((item) =>
    Array.from({ length: item.quantity }, () => ({
      order_item_id: item.id,
      deal_tier_id: item.deal_tier_id,
      code: generateVoucherCode(),
    })),
  )

  const { error: rpcError } = await admin.rpc('confirm_order_payment', {
    p_order_id: order.id,
    p_vnp_transaction_no: verified.transactionNo,
    p_vnp_response_code: verified.responseCode,
    p_voucher_rows: voucherRows,
  })

  if (rpcError) {
    // VNPay has already captured the payment at this point -- this branch
    // (e.g. an oversell race hitting the deals quantity check) needs a
    // human to reconcile and refund through VNPay's own dashboard; this
    // app cannot move money automatically.
    await admin
      .from('orders')
      .update({
        status: 'failed',
        vnp_transaction_no: verified.transactionNo,
        vnp_response_code: verified.responseCode,
      })
      .eq('id', order.id)
    return NextResponse.json({ RspCode: '99', Message: 'Unknown error' })
  }

  return NextResponse.json({ RspCode: '00', Message: 'Confirm Success' })
}
