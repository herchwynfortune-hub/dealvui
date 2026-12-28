'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { getOwnMerchant } from '@/lib/merchants'
import { listOwnPayoutRequests, requestPayout } from '@/lib/payouts'
import type { PayoutRequest } from '@/lib/types'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

export default function MerchantPayoutsPage() {
  const { session, loading } = useAuth()
  const supabase = createClient()
  const [merchantId, setMerchantId] = useState<string | null>(null)
  const [requests, setRequests] = useState<PayoutRequest[]>([])
  const [amount, setAmount] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!session) return
    const merchant = await getOwnMerchant(supabase, session.user.id)
    if (!merchant) return
    setMerchantId(merchant.id)
    setRequests(await listOwnPayoutRequests(supabase, merchant.id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session])

  useEffect(() => {
    load()
  }, [load])

  if (loading) return null
  if (!session) return <p className="p-8 text-center text-dv-grey">Vui lòng đăng nhập.</p>

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!merchantId) return
    setSubmitting(true)
    setError(null)
    try {
      await requestPayout(supabase, merchantId, amount)
      setAmount(0)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <h1 className="mb-2 text-xl font-extrabold text-dv-black">Yêu cầu thanh toán</h1>
      <p className="mb-6 text-sm text-dv-grey">
        Quản trị viên sẽ chuyển khoản thủ công cho bạn và đánh dấu yêu cầu là &ldquo;Đã thanh toán&rdquo;.
      </p>

      <form onSubmit={handleSubmit} className="mb-8 flex gap-2">
        <input
          type="number"
          min={1}
          required
          placeholder="Số tiền (đ)"
          value={amount || ''}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="flex-1 rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-dv-control bg-dv-black px-4 py-2 font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
        >
          Gửi yêu cầu
        </button>
      </form>
      {error && <p className="mb-4 text-sm font-semibold text-dv-red">{error}</p>}

      <div className="space-y-2">
        {requests.map((r) => (
          <div key={r.id} className="flex items-center justify-between rounded-dv-control border-2 border-dv-black/15 p-3">
            <span className="font-semibold text-dv-black">{formatVnd(r.amount)}</span>
            <span className={`text-sm font-semibold ${r.status === 'paid' ? 'text-green-600' : 'text-amber-600'}`}>
              {r.status === 'paid' ? 'Đã thanh toán' : 'Đang chờ'}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
