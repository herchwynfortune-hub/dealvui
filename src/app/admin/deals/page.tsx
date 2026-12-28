'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { listPendingDeals, approveDeal, rejectDeal } from '@/lib/deals'
import type { DealWithRelations } from '@/lib/types'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

export default function AdminDealsPage() {
  const { profile, loading } = useAuth()
  const supabase = createClient()
  const [deals, setDeals] = useState<DealWithRelations[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setDeals(await listPendingDeals(supabase))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (profile?.role === 'admin') load()
  }, [profile, load])

  if (loading) return null
  if (profile?.role !== 'admin') return <p className="p-8 text-center text-dv-grey">Chỉ quản trị viên mới có quyền truy cập.</p>

  async function handleApprove(id: string) {
    setBusyId(id)
    await approveDeal(supabase, id)
    await load()
    setBusyId(null)
  }

  async function handleReject(id: string) {
    const reason = window.prompt('Lý do từ chối?')
    if (reason === null) return
    setBusyId(id)
    await rejectDeal(supabase, id, reason)
    await load()
    setBusyId(null)
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Duyệt ưu đãi</h1>
      {deals.length === 0 ? (
        <p className="text-dv-grey">Không có ưu đãi nào đang chờ duyệt.</p>
      ) : (
        <div className="space-y-3">
          {deals.map((deal) => (
            <div key={deal.id} className="rounded-dv-control border-2 border-dv-black/15 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold text-dv-black">{deal.title}</p>
                  <p className="text-sm text-dv-grey">
                    {deal.merchant?.business_name} · {formatVnd(deal.deal_price)} ({formatVnd(deal.original_price)})
                  </p>
                  <p className="text-sm text-dv-grey">Số lượng: {deal.quantity_total}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApprove(deal.id)}
                    disabled={busyId === deal.id}
                    className="rounded-dv-control bg-green-600 px-3 py-1.5 text-sm font-extrabold text-white hover:bg-green-700 disabled:opacity-50"
                  >
                    Duyệt
                  </button>
                  <button
                    onClick={() => handleReject(deal.id)}
                    disabled={busyId === deal.id}
                    className="rounded-dv-control bg-dv-red px-3 py-1.5 text-sm font-extrabold text-white hover:bg-dv-red/85 disabled:opacity-50"
                  >
                    Từ chối
                  </button>
                </div>
              </div>
              {deal.description && <p className="mt-2 text-sm text-dv-black/80">{deal.description}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
