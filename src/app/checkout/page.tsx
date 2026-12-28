'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

export default function CheckoutPage() {
  const { session, loading } = useAuth()
  const { items, totalAmount } = useCart()
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (loading) return null

  if (!session) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-dv-grey">Vui lòng đăng nhập để thanh toán.</p>
        <Link href="/login?next=/checkout" className="mt-4 inline-block font-semibold text-dv-red hover:underline">
          Đăng nhập
        </Link>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-dv-grey">Giỏ hàng trống.</p>
        <Link href="/search" className="mt-4 inline-block font-semibold text-dv-red hover:underline">
          Khám phá ưu đãi
        </Link>
      </div>
    )
  }

  async function handlePay() {
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/vnpay/create-payment-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Không thể tạo thanh toán')
      // Cart is cleared on the return page once the order is confirmed --
      // not here, since the redirect to VNPay could still be interrupted.
      router.push(data.paymentUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Thanh toán</h1>

      <div className="space-y-2 rounded-dv-control border-2 border-dv-black/15 p-4">
        {items.map((item) => (
          <div key={item.tierId} className="flex justify-between text-sm text-dv-black">
            <span>
              {item.title} ({item.tierLabel}) × {item.quantity}
            </span>
            <span>{formatVnd(item.dealPrice * item.quantity)}</span>
          </div>
        ))}
        <div className="flex justify-between border-t-2 border-dv-black/15 pt-2 font-extrabold text-dv-black">
          <span>Tổng cộng</span>
          <span className="text-dv-red">{formatVnd(totalAmount)}</span>
        </div>
      </div>

      {error && <p className="mt-3 text-sm font-semibold text-dv-red">{error}</p>}

      <button
        onClick={handlePay}
        disabled={submitting}
        className="mt-6 min-h-[46px] w-full rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
      >
        {submitting ? 'Đang chuyển đến VNPay...' : 'Thanh toán qua VNPay'}
      </button>
    </div>
  )
}
