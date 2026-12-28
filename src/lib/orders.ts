import type { SupabaseClient } from '@supabase/supabase-js'
import { customAlphabet } from 'nanoid'
import type { CartItem, Order, OrderItem } from '@/lib/types'

// Alphanumeric, no ambiguous characters -- safe to show/read back to a customer.
const nanoid = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 14)

export function generateTxnRef(): string {
  return `VD${nanoid()}`
}

/** Creates a pending order + its line items from the cart. Does not touch
 * payment or vouchers -- that only happens once the VNPay IPN confirms
 * payment (see lib/vnpay.ts). */
export async function createPendingOrder(
  supabase: SupabaseClient,
  customerId: string,
  items: CartItem[],
): Promise<{ order: Order; items: OrderItem[] }> {
  const totalAmount = items.reduce((sum, i) => sum + i.dealPrice * i.quantity, 0)

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      customer_id: customerId,
      status: 'pending',
      total_amount: totalAmount,
      vnp_txn_ref: generateTxnRef(),
    })
    .select()
    .single()
  if (orderError) throw orderError

  const { data: orderItems, error: itemsError } = await supabase
    .from('order_items')
    .insert(
      items.map((i) => ({
        order_id: order.id,
        deal_id: i.dealId,
        deal_tier_id: i.tierId,
        unit_price: i.dealPrice,
        quantity: i.quantity,
        subtotal: i.dealPrice * i.quantity,
      })),
    )
    .select()
  if (itemsError) throw itemsError

  return { order, items: orderItems }
}

export async function getOrderById(supabase: SupabaseClient, orderId: string): Promise<Order | null> {
  const { data } = await supabase.from('orders').select('*').eq('id', orderId).single()
  return data ?? null
}

export async function listOwnOrders(supabase: SupabaseClient, customerId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function listAllOrders(supabase: SupabaseClient): Promise<Order[]> {
  const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data
}
