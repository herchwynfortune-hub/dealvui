'use client'

import Link from 'next/link'
import { useCart } from '@/contexts/CartContext'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

export default function CartPage() {
  const { items, setQuantity, removeItem, totalAmount } = useCart()

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-dv-grey">Giỏ hàng của bạn đang trống.</p>
        <Link href="/search" className="mt-4 inline-block font-semibold text-dv-red hover:underline">
          Khám phá ưu đãi
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Giỏ hàng</h1>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.tierId} className="flex items-center gap-3 rounded-dv-control border-2 border-dv-black/15 p-3">
            <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-dv-badge bg-dv-pale-yellow">
              {item.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
              )}
            </div>
            <div className="flex-1">
              <Link href={`/deals/${item.slug}`} className="text-sm font-semibold text-dv-black hover:text-dv-red">
                {item.title}
              </Link>
              <p className="text-xs text-dv-grey">{item.tierLabel}</p>
              <p className="text-sm font-bold text-dv-red">{formatVnd(item.dealPrice)}</p>
            </div>
            <input
              type="number"
              min={1}
              value={item.quantity}
              onChange={(e) => setQuantity(item.tierId, Number(e.target.value))}
              className="w-16 rounded-dv-control border-2 border-dv-black/15 px-2 py-1 text-sm"
            />
            <button onClick={() => removeItem(item.tierId)} className="text-sm font-semibold text-dv-grey hover:text-dv-red">
              Xóa
            </button>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between border-t-2 border-dv-black/15 pt-4">
        <span className="font-extrabold text-dv-black">Tổng cộng</span>
        <span className="text-xl font-black text-dv-red">{formatVnd(totalAmount)}</span>
      </div>

      <Link
        href="/checkout"
        className="mt-6 flex min-h-[46px] items-center justify-center rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85"
      >
        Tiến hành thanh toán
      </Link>
    </div>
  )
}
