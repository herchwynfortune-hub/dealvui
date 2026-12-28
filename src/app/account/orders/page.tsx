import { createClient } from '@/lib/supabase/server'
import { listOwnOrders } from '@/lib/orders'
import { redirect } from 'next/navigation'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

const statusLabel: Record<string, string> = {
  pending: 'Đang chờ',
  paid: 'Đã thanh toán',
  failed: 'Thất bại',
  cancelled: 'Đã hủy',
}

export default async function OrdersPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/account/orders')

  const orders = await listOwnOrders(supabase, user.id)

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Đơn hàng của tôi</h1>
      {orders.length === 0 ? (
        <p className="text-dv-grey">Bạn chưa có đơn hàng nào.</p>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order.id} className="flex items-center justify-between rounded-dv-control border-2 border-dv-black/15 p-4">
              <div>
                <p className="font-mono text-xs text-dv-grey">{order.vnp_txn_ref}</p>
                <p className="text-sm text-dv-grey">{new Date(order.created_at).toLocaleString('vi-VN')}</p>
              </div>
              <div className="text-right">
                <p className="font-extrabold text-dv-red">{formatVnd(order.total_amount)}</p>
                <p className="text-sm text-dv-grey">{statusLabel[order.status] ?? order.status}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
