'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MerchantProfileForm } from '@/components/internal/MerchantProfileForm'
import type { Merchant } from '@/lib/types'

export default function NewMerchantPage() {
  const router = useRouter()
  const [created, setCreated] = useState<Merchant | null>(null)

  if (created) {
    return (
      <div className="mx-auto max-w-lg">
        <h1 className="mb-2 text-xl font-extrabold text-dv-black">Đã tạo hồ sơ người bán</h1>
        <p className="mb-6 text-dv-grey">
          {created.business_name} đã được thêm vào hệ thống. Một lời mời đăng nhập đã được gửi đến{' '}
          {created.contact_email}.
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => router.push('/internal/deals/new')}
            className="min-h-[46px] flex-1 rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85"
          >
            Tạo ưu đãi cho người bán này
          </button>
          <button
            onClick={() => setCreated(null)}
            className="min-h-[46px] flex-1 rounded-dv-control border-2 border-dv-black text-[17px] font-extrabold text-dv-black hover:bg-dv-pale-yellow"
          >
            Thêm người bán khác
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Thêm người bán mới</h1>
      <MerchantProfileForm onCreated={setCreated} />
    </div>
  )
}
