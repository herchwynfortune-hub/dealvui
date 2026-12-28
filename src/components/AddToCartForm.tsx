'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from '@/contexts/CartContext'
import type { DealWithRelations } from '@/lib/types'

export function AddToCartForm({ deal }: { deal: DealWithRelations }) {
  const { addItem } = useCart()
  const router = useRouter()
  const remaining = deal.quantity_total - deal.quantity_sold
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  if (remaining <= 0) {
    return (
      <p className="rounded-dv-control bg-dv-pale-yellow px-4 py-2 text-sm font-semibold text-dv-black">
        Ưu đãi này đã hết suất.
      </p>
    )
  }

  function handleAdd() {
    addItem({
      dealId: deal.id,
      slug: deal.slug,
      title: deal.title,
      dealPrice: deal.deal_price,
      quantity,
      imageUrl: deal.images[0] ?? null,
    })
    setAdded(true)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <label className="text-sm font-semibold text-dv-grey">Số lượng</label>
        <input
          type="number"
          min={1}
          max={remaining}
          value={quantity}
          onChange={(e) => setQuantity(Math.max(1, Math.min(remaining, Number(e.target.value))))}
          className="w-20 rounded-dv-control border-2 border-dv-black/15 px-2 py-1"
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={handleAdd}
          className="min-h-[46px] flex-1 rounded-dv-control border-2 border-dv-black px-4 text-[17px] font-extrabold text-dv-black hover:bg-dv-pale-yellow"
        >
          Thêm vào giỏ
        </button>
        <button
          onClick={() => {
            handleAdd()
            router.push('/cart')
          }}
          className="min-h-[46px] flex-1 rounded-dv-control bg-dv-black px-4 text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85"
        >
          Mua ngay
        </button>
      </div>
      {added && <p className="text-xs font-semibold text-green-600">Đã thêm vào giỏ hàng.</p>}
    </div>
  )
}
