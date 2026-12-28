'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { listAllPayoutRequests, markPayoutPaid, type PayoutRequestWithMerchant } from '@/lib/payouts'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

export default function AdminPayoutsPage() {
  const { profile, loading } = useAuth()
  const supabase = createClient()
  const [requests, setRequests] = useState<PayoutRequestWithMerchant[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setRequests(await listAllPayoutRequests(supabase))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (profile?.role === 'admin') load()
  }, [profile, load])

  if (loading) return null
  if (profile?.role !== 'admin') return <p className="p-8 text-center text-dv-grey">Chỉ quản trị viên mới có quyền truy cập.</p>

  async function handleMarkPaid(id: string) {
    setBusyId(id)
    await markPayoutPaid(supabase, id)
    await load()
    setBusyId(null)
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-2 text-xl font-extrabold text-dv-black">Yêu cầu thanh toán</h1>
      <p className="mb-6 text-sm text-dv-grey">
        Chuyển khoản thủ công cho người bán qua ngân hàng/VNPay của bạn, sau đó đánh dấu &ldquo;Đã thanh toán&rdquo; ở đây.
        Hệ thống không tự động chuyển tiền.
      </p>
      <div className="space-y-2">
        {requests.map((r) => (
          <div key={r.id} className="flex items-center justify-between rounded-dv-control border-2 border-dv-black/15 p-4">
            <div>
              <p className="font-extrabold text-dv-black">{r.merchant?.business_name} · {formatVnd(r.amount)}</p>
              <p className="text-sm text-dv-grey">{new Date(r.requested_at).toLocaleString('vi-VN')}</p>
              {r.merchant?.bank_name && (
                <p className="text-xs text-dv-grey">
                  {r.merchant.bank_name} · {r.merchant.bank_account_number} · {r.merchant.bank_account_name}
                </p>
              )}
            </div>
            {r.status === 'paid' ? (
              <span className="text-sm font-semibold text-green-600">Đã thanh toán</span>
            ) : (
              <button
                onClick={() => handleMarkPaid(r.id)}
                disabled={busyId === r.id}
                className="rounded-dv-control bg-dv-black px-3 py-1.5 text-sm font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
              >
                Đánh dấu đã thanh toán
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
