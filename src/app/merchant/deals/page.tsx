import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getOwnMerchant } from '@/lib/merchants'
import { listMerchantDeals } from '@/lib/deals'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

const statusLabel: Record<string, string> = {
  draft: 'Nháp',
  pending_review: 'Chờ duyệt',
  active: 'Đang hoạt động',
  rejected: 'Bị từ chối',
  expired: 'Hết hạn',
  sold_out: 'Hết suất',
}

const statusColor: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-600',
  pending_review: 'bg-amber-100 text-amber-700',
  active: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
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
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-dv-black">Ưu đãi của tôi</h1>
        <Link
          href="/merchant/deals/new"
          className="rounded-dv-control bg-dv-black px-4 py-2 font-extrabold text-dv-yellow hover:bg-dv-black/85"
        >
          Tạo ưu đãi mới
        </Link>
      </div>

      {deals.length === 0 ? (
        <p className="text-dv-grey">Bạn chưa có ưu đãi nào.</p>
      ) : (
        <div className="space-y-3">
          {deals.map((deal) => (
            <div key={deal.id} className="flex items-center justify-between rounded-dv-control border-2 border-dv-black/15 p-4">
              <div>
                <p className="font-bold text-dv-black">{deal.title}</p>
                <p className="text-sm text-dv-grey">
                  {formatVnd(deal.deal_price)} · Đã bán {deal.quantity_sold}/{deal.quantity_total}
                </p>
                {deal.status === 'rejected' && deal.rejection_reason && (
                  <p className="mt-1 text-xs text-dv-red">Lý do từ chối: {deal.rejection_reason}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusColor[deal.status]}`}>
                  {statusLabel[deal.status]}
                </span>
                <Link href={`/merchant/deals/${deal.id}/edit`} className="text-sm font-semibold text-dv-red hover:underline">
                  Chỉnh sửa
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
