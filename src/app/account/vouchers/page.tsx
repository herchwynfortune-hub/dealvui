import { createClient } from '@/lib/supabase/server'
import { listOwnVouchers } from '@/lib/vouchers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { VoucherQr } from '@/components/VoucherQr'

const statusLabel: Record<string, string> = {
  unused: 'Chưa sử dụng',
  redeemed: 'Đã sử dụng',
  expired: 'Hết hạn',
}

export default async function VouchersPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/account/vouchers')

  const vouchers = await listOwnVouchers(supabase, user.id)

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Voucher của tôi</h1>
      {vouchers.length === 0 ? (
        <p className="text-dv-grey">
          Bạn chưa có voucher nào.{' '}
          <Link href="/search" className="font-semibold text-dv-red hover:underline">
            Khám phá ưu đãi
          </Link>
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {vouchers.map((voucher) => (
            <div key={voucher.id} className="rounded-dv-card border-2 border-dv-black p-4">
              <p className="mb-2 text-sm font-semibold text-dv-black">{voucher.deal?.title ?? 'Ưu đãi'}</p>
              <div className={voucher.status !== 'unused' ? 'opacity-40' : ''}>
                <VoucherQr code={voucher.code} size={140} />
              </div>
              <p className="mt-2 text-center text-xs font-semibold text-dv-grey">{statusLabel[voucher.status]}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
