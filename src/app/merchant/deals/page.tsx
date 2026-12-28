import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getOwnMerchant } from '@/lib/merchants'
import { listMerchantDeals } from '@/lib/deals'
import { MERCHANT_DEAL_STATUS_LABEL } from '@/lib/deal-status-labels'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

const statusColor: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-600',
  pending_city_planning: 'bg-amber-100 text-amber-700',
  pending_editorial: 'bg-amber-100 text-amber-700',
  pending_qa: 'bg-amber-100 text-amber-700',
  pending_scheduling: 'bg-amber-100 text-amber-700',
  scheduled: 'bg-blue-100 text-blue-700',
  active: 'bg-green-100 text-green-700',
  expired: 'bg-gray-100 text-gray-600',
  sold_out: 'bg-blue-100 text-blue-700',
}

export default async function MerchantDealsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/merchant/deals')

  const merchant = await getOwnMerchant(supabase, user.id)
  if (!merchant) redirect('/merchant/onboarding')

  const deals = await listMerchantDeals(supabase, merchant.id)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-2 text-xl font-extrabold text-dv-black">Ưu đãi của tôi</h1>
      <p className="mb-6 text-sm text-dv-grey">
        Đội ngũ VietDeal xây dựng và quản lý ưu đãi cho bạn. Đây là nơi bạn theo dõi tiến trình.
      </p>

      {deals.length === 0 ? (
        <p className="text-dv-grey">Bạn chưa có ưu đãi nào.</p>
      ) : (
        <div className="space-y-3">
          {deals.map((deal) => {
            const sold = deal.tiers.reduce((s, t) => s + t.quantity_sold, 0)
            const total = deal.tiers.reduce((s, t) => s + t.quantity_total, 0)
            return (
              <div key={deal.id} className="flex items-center justify-between rounded-dv-control border-2 border-dv-black/15 p-4">
                <div>
                  <p className="font-bold text-dv-black">{deal.title}</p>
                  <p className="text-sm text-dv-grey">Đã bán {sold}/{total}</p>
                  {deal.tiers.map((tier) => (
                    <p key={tier.id} className="text-xs text-dv-grey">
                      {tier.label}: {formatVnd(tier.deal_price)}
                    </p>
                  ))}
                </div>
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusColor[deal.status]}`}>
                  {MERCHANT_DEAL_STATUS_LABEL[deal.status]}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
