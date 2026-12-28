'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useCart } from '@/contexts/CartContext'

type PollStatus = 'checking' | 'paid' | 'failed' | 'pending' | 'not_found'

/** UX only. The browser landing here (or not) never confirms a payment --
 * it just polls the DB for what the VNPay IPN handler has (or hasn't yet)
 * written, since the IPN call can arrive before or after this redirect. */
function ReturnContent() {
  const searchParams = useSearchParams()
  const { clear } = useCart()
  const txnRef = searchParams.get('vnp_TxnRef')
  const [status, setStatus] = useState<PollStatus>('checking')

  useEffect(() => {
    if (!txnRef) {
      setStatus('not_found')
      return
    }

    let attempts = 0
    let cancelled = false

    async function poll() {
      attempts += 1
      try {
        const res = await fetch(`/api/orders/${txnRef}/status`)
        if (res.ok) {
          const data = await res.json()
          if (cancelled) return
          if (data.status === 'paid') {
            setStatus('paid')
            clear()
            return
          }
          if (data.status === 'failed' || data.status === 'cancelled') {
            setStatus('failed')
            return
          }
        }
      } catch {
        // Keep polling -- a transient network error shouldn't flip to "failed".
      }
      if (attempts < 10 && !cancelled) {
        setTimeout(poll, 1500)
      } else if (!cancelled) {
        setStatus('pending')
      }
    }

    poll()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txnRef])

  if (status === 'checking') {
    return <p className="text-dv-grey">Đang xác nhận thanh toán...</p>
  }

  if (status === 'paid') {
    return (
      <>
        <h1 className="text-xl font-extrabold text-green-700">Thanh toán thành công!</h1>
        <p className="mt-2 text-dv-grey">Voucher của bạn đã sẵn sàng.</p>
        <Link href="/account/vouchers" className="mt-4 inline-block font-semibold text-dv-red hover:underline">
          Xem voucher của tôi
        </Link>
      </>
    )
  }

  if (status === 'failed') {
    return (
      <>
        <h1 className="text-xl font-extrabold text-dv-red">Thanh toán không thành công</h1>
        <p className="mt-2 text-dv-grey">Vui lòng thử lại hoặc liên hệ hỗ trợ.</p>
        <Link href="/cart" className="mt-4 inline-block font-semibold text-dv-red hover:underline">
          Quay lại giỏ hàng
        </Link>
      </>
    )
  }

  if (status === 'not_found') {
    return <p className="text-dv-grey">Không tìm thấy thông tin đơn hàng.</p>
  }

  return (
    <>
      <h1 className="text-xl font-extrabold text-dv-black">Đang xử lý...</h1>
      <p className="mt-2 text-dv-grey">
        Thanh toán của bạn đang được xác nhận. Vui lòng kiểm tra lại{' '}
        <Link href="/account/orders" className="font-semibold text-dv-red hover:underline">
          đơn hàng
        </Link>{' '}
        sau ít phút.
      </p>
    </>
  )
}

export default function CheckoutReturnPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <Suspense>
        <ReturnContent />
      </Suspense>
    </div>
  )
}
