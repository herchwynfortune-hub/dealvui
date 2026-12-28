'use client'

import { useState } from 'react'
import { Scanner } from '@yudiel/react-qr-scanner'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { redeemVoucher } from '@/lib/vouchers'

type RedeemResult = { ok: true; dealTitle: string } | { ok: false; message: string }

export default function MerchantRedeemPage() {
  const { session, loading } = useAuth()
  const supabase = createClient()
  const [code, setCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [result, setResult] = useState<RedeemResult | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (loading) return null
  if (!session) return <p className="p-8 text-center text-dv-grey">Vui lòng đăng nhập.</p>

  async function doRedeem(rawCode: string) {
    if (!rawCode.trim() || submitting) return
    setSubmitting(true)
    setResult(null)
    try {
      const { voucher, reason } = await redeemVoucher(supabase, rawCode, session!.user.id)
      if (!voucher) {
        setResult({ ok: false, message: reason === 'not_found_or_already_redeemed' ? 'Mã không hợp lệ hoặc đã được sử dụng.' : 'Lỗi không xác định.' })
        return
      }
      const { data: deal } = await supabase.from('deals').select('title').eq('id', voucher.deal_id).single()
      setResult({ ok: true, dealTitle: deal?.title ?? 'Ưu đãi' })
      setCode('')
    } catch (err) {
      setResult({ ok: false, message: err instanceof Error ? err.message : 'Đã xảy ra lỗi' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-8">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Đổi voucher</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          doRedeem(code)
        }}
        className="flex gap-2"
      >
        <input
          placeholder="Nhập mã voucher"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="flex-1 rounded-dv-control border-2 border-dv-black/15 px-3 py-2 font-mono"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-dv-control bg-dv-black px-4 py-2 font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
        >
          Đổi
        </button>
      </form>

      <button onClick={() => setScanning((s) => !s)} className="mt-3 text-sm font-semibold text-dv-red hover:underline">
        {scanning ? 'Đóng camera' : 'Quét mã QR bằng camera'}
      </button>

      {scanning && (
        <div className="mt-3 overflow-hidden rounded-dv-control border-2 border-dv-black">
          <Scanner
            onScan={(detected) => {
              const value = detected[0]?.rawValue
              if (value) {
                setScanning(false)
                doRedeem(value)
              }
            }}
          />
        </div>
      )}

      {result && (
        <div className={`mt-4 rounded-dv-control p-3 text-sm font-semibold ${result.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-dv-red'}`}>
          {result.ok ? `Đã đổi thành công: ${result.dealTitle}` : result.message}
        </div>
      )}
    </div>
  )
}
