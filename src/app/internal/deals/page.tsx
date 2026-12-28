'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { listDealsByStatus } from '@/lib/deals'
import { DEAL_STATUS_LABEL, STATUS_ACTING_ROLE } from '@/lib/deal-status-labels'
import type { DealStatus, DealWithRelations } from '@/lib/types'

const ALL_STATUSES: DealStatus[] = [
  'draft',
  'pending_city_planning',
  'pending_editorial',
  'pending_qa',
  'pending_scheduling',
  'scheduled',
  'active',
  'sold_out',
  'expired',
]

export default function InternalDealsPage() {
  const { profile } = useAuth()
  const supabase = createClient()
  const [status, setStatus] = useState<DealStatus>('draft')
  const [deals, setDeals] = useState<DealWithRelations[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (s: DealStatus) => {
    setLoading(true)
    setDeals(await listDealsByStatus(supabase, s))
    setLoading(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load(status)
  }, [status, load])

  return (
    <div>
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Ưu đãi</h1>

      <div className="mb-4 flex flex-wrap gap-2">
        {ALL_STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`rounded-full px-3 py-1 text-sm font-semibold ${
              status === s ? 'bg-dv-black text-dv-yellow' : 'bg-dv-pale-yellow text-dv-black'
            }`}
          >
            {DEAL_STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-dv-grey">Đang tải...</p>
      ) : deals.length === 0 ? (
        <p className="text-dv-grey">Không có ưu đãi nào ở giai đoạn này.</p>
      ) : (
        <div className="space-y-2">
          {deals.map((deal) => {
            const yourTurn = profile && STATUS_ACTING_ROLE[deal.status] === profile.role
            return (
              <Link
                key={deal.id}
                href={`/internal/deals/${deal.id}`}
                className="flex items-center justify-between rounded-dv-control border-2 border-dv-black/15 p-4 hover:border-dv-black"
              >
                <div>
                  <p className="font-bold text-dv-black">{deal.title}</p>
                  <p className="text-sm text-dv-grey">
                    {deal.merchant?.business_name}
                    {deal.city?.name ? ` · ${deal.city.name}` : ''}
                    {deal.commission_percent != null ? ` · Hoa hồng ${deal.commission_percent}%` : ''}
                  </p>
                </div>
                {yourTurn && (
                  <span className="rounded-full bg-dv-red px-2 py-0.5 text-xs font-bold text-white">Đến lượt bạn</span>
                )}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
