'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { createMerchant, getOwnMerchant } from '@/lib/merchants'
import { listCities } from '@/lib/cities'
import type { City } from '@/lib/types'

export default function MerchantOnboardingPage() {
  const { session, loading: authLoading } = useAuth()
  const supabase = createClient()
  const router = useRouter()

  const [cities, setCities] = useState<City[]>([])
  const [checking, setChecking] = useState(true)
  const [businessName, setBusinessName] = useState('')
  const [description, setDescription] = useState('')
  const [address, setAddress] = useState('')
  const [cityId, setCityId] = useState('')
  const [phone, setPhone] = useState('')
  const [bankName, setBankName] = useState('')
  const [bankAccountNumber, setBankAccountNumber] = useState('')
  const [bankAccountName, setBankAccountName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!session) return
    listCities(supabase).then(setCities)
    getOwnMerchant(supabase, session.user.id).then((existing) => {
      if (existing) router.replace('/merchant/dashboard')
      setChecking(false)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session])

  if (authLoading || checking) return null
  if (!session) {
    router.replace('/login?next=/merchant/onboarding')
    return null
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await createMerchant(supabase, {
        owner_id: session!.user.id,
        business_name: businessName,
        description,
        address,
        city_id: cityId || null,
        phone,
        bank_name: bankName,
        bank_account_number: bankAccountNumber,
        bank_account_name: bankAccountName,
      })
      router.push('/merchant/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <h1 className="mb-2 text-xl font-extrabold text-dv-black">Đăng ký trở thành người bán</h1>
      <p className="mb-6 text-sm text-dv-grey">
        Hồ sơ của bạn sẽ được quản trị viên xét duyệt trước khi bạn có thể đăng ưu đãi.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          required
          placeholder="Tên doanh nghiệp"
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />
        <textarea
          placeholder="Mô tả doanh nghiệp"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
          rows={3}
        />
        <input
          placeholder="Địa chỉ"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />
        <select
          value={cityId}
          onChange={(e) => setCityId(e.target.value)}
          className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        >
          <option value="">Chọn thành phố</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          placeholder="Số điện thoại"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />

        <div className="rounded-dv-control bg-dv-pale-yellow p-3">
          <p className="mb-2 text-xs font-semibold text-dv-black">
            Thông tin ngân hàng để quản trị viên chuyển tiền thanh toán cho bạn (thủ công, ngoài hệ thống).
          </p>
          <div className="space-y-2">
            <input
              placeholder="Tên ngân hàng"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
            />
            <input
              placeholder="Số tài khoản"
              value={bankAccountNumber}
              onChange={(e) => setBankAccountNumber(e.target.value)}
              className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
            />
            <input
              placeholder="Tên chủ tài khoản"
              value={bankAccountName}
              onChange={(e) => setBankAccountName(e.target.value)}
              className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
            />
          </div>
        </div>

        {error && <p className="text-sm font-semibold text-dv-red">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="min-h-[46px] w-full rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
        >
          {submitting ? 'Đang gửi...' : 'Gửi đăng ký'}
        </button>
      </form>
    </div>
  )
}
