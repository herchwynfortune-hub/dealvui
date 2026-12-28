'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from '@/contexts/CartContext'
import type { DealWithRelations } from '@/lib/types'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

export function AddToCartForm({ deal }: { deal: DealWithRelations }) {
  const { addItem } = useCart()
  const router = useRouter()
  const tiersInStock = deal.tiers.filter((t) => t.quantity_total - t.quantity_sold > 0)
  const [selectedTierId, setSelectedTierId] = useState(tiersInStock[0]?.id ?? '')
  const selectedTier = deal.tiers.find((t) => t.id === selectedTierId)
  const remaining = selectedTier ? selectedTier.quantity_total - selectedTier.quantity_sold : 0
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  if (tiersInStock.length === 0) {
    return (
      <p className="rounded-dv-control bg-dv-pale-yellow px-4 py-2 text-sm font-semibold text-dv-black">
        Ưu đãi này đã hết suất.
      </p>
    )
  }

  function handleAdd() {
    if (!selectedTier) return
    addItem({
      dealId: deal.id,
      tierId: selectedTier.id,
      tierLabel: selectedTier.label,
      slug: deal.slug,
      title: deal.title,
      dealPrice: selectedTier.deal_price,
      quantity,
      imageUrl: deal.images[0] ?? null,
    })
    setAdded(true)
  }

  return (
    <div className="space-y-3">
      {deal.tiers.length > 1 && (
        <div className="space-y-2">
          <label className="text-sm font-semibold text-dv-grey">Chọn lựa chọn</label>
          {deal.tiers.map((tier) => {
            const tierRemaining = tier.quantity_total - tier.quantity_sold
            const soldOut = tierRemaining <= 0
            return (
              <label
                key={tier.id}
                className={`flex items-center justify-between rounded-dv-control border-2 px-3 py-2 ${
                  soldOut
                    ? 'cursor-not-allowed border-dv-black/10 opacity-50'
                    : selectedTierId === tier.id
                      ? 'cursor-pointer border-dv-black bg-dv-pale-yellow'
                      : 'cursor-pointer border-dv-black/15'
                }`}
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="tier"
                    value={tier.id}
                    checked={selectedTierId === tier.id}
                    disabled={soldOut}
                    onChange={() => {
                      setSelectedTierId(tier.id)
                      setQuantity(1)
                    }}
                  />
                  <span className="text-sm font-semibold text-dv-black">{tier.label}</span>
                </span>
                <span className="font-black text-dv-red">{formatVnd(tier.deal_price)}</span>
              </label>
            )
          })}
        </div>
      )}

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
