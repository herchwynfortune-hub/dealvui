'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { listAllOrders } from '@/lib/orders'
import type { Order } from '@/lib/types'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

const statusLabel: Record<string, string> = {
  pending: 'Đang chờ',
  paid: 'Đã thanh toán',
  failed: 'Thất bại',
  cancelled: 'Đã hủy',
}

export default function AdminOrdersPage() {
  const { profile, loading } = useAuth()
  const supabase = createClient()
  const [orders, setOrders] = useState<Order[]>([])

  useEffect(() => {
    if (profile?.role === 'admin') listAllOrders(supabase).then(setOrders)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile])

  if (loading) return null
  if (profile?.role !== 'admin') return <p className="p-8 text-center text-dv-grey">Chỉ quản trị viên mới có quyền truy cập.</p>

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Tất cả đơn hàng</h1>
      <div className="space-y-2">
        {orders.map((order) => (
          <div key={order.id} className="flex items-center justify-between rounded-dv-control border-2 border-dv-black/15 p-3">
            <div>
              <p className="font-mono text-xs text-dv-grey">{order.vnp_txn_ref}</p>
              <p className="text-sm text-dv-grey">{new Date(order.created_at).toLocaleString('vi-VN')}</p>
            </div>
            <div className="text-right">
              <p className="font-extrabold text-dv-black">{formatVnd(order.total_amount)}</p>
              <p className="text-sm text-dv-grey">{statusLabel[order.status] ?? order.status}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
