import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getOwnMerchant } from '@/lib/merchants'
import { listMerchantDeals } from '@/lib/deals'

const statusLabel: Record<string, string> = {
  pending: 'Đang chờ duyệt',
  approved: 'Đã duyệt',
  suspended: 'Bị tạm ngưng',
}

export default async function MerchantDashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/merchant/dashboard')

  const merchant = await getOwnMerchant(supabase, user.id)
  if (!merchant) redirect('/merchant/onboarding')

  const deals = await listMerchantDeals(supabase, merchant.id)
  const totalSold = deals.reduce((sum, d) => sum + d.tiers.reduce((s, t) => s + t.quantity_sold, 0), 0)
  const activeDeals = deals.filter((d) => d.status === 'active').length

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-extrabold text-dv-black">{merchant.business_name}</h1>
        <p className="text-sm text-dv-grey">Trạng thái: {statusLabel[merchant.status]}</p>
      </div>

      <div className="mb-6 rounded-dv-control bg-dv-pale-yellow p-4 text-sm text-dv-black">
        Đội ngũ VietDeal sẽ liên hệ với bạn để lên ưu đãi mới. Bạn có thể theo dõi tiến trình ở mục &ldquo;Quản lý ưu
        đãi&rdquo;.
      </div>

      <div className="mb-6 grid grid-cols-3 gap-4">
        <div className="rounded-dv-control border-2 border-dv-black/15 p-4">
          <p className="text-2xl font-black text-dv-black">{deals.length}</p>
          <p className="text-sm text-dv-grey">Tổng số ưu đãi</p>
        </div>
        <div className="rounded-dv-control border-2 border-dv-black/15 p-4">
          <p className="text-2xl font-black text-dv-black">{activeDeals}</p>
          <p className="text-sm text-dv-grey">Đang hoạt động</p>
        </div>
        <div className="rounded-dv-control border-2 border-dv-black/15 p-4">
          <p className="text-2xl font-black text-dv-black">{totalSold}</p>
          <p className="text-sm text-dv-grey">Suất đã bán</p>
        </div>
      </div>

      <div className="mb-4 flex gap-4 text-sm font-semibold">
        <Link href="/merchant/deals" className="text-dv-red hover:underline">
          Quản lý ưu đãi
        </Link>
        <Link href="/merchant/redeem" className="text-dv-red hover:underline">
          Đổi voucher
        </Link>
        <Link href="/merchant/payouts" className="text-dv-red hover:underline">
          Thanh toán
        </Link>
      </div>
    </div>
  )
}
