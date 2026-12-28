'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { createMerchantProfile } from '@/lib/merchants'
import { listCities } from '@/lib/cities'
import type { City, Merchant } from '@/lib/types'

export function MerchantProfileForm({ onCreated }: { onCreated: (merchant: Merchant) => void }) {
  const supabase = createClient()
  const [cities, setCities] = useState<City[]>([])
  const [businessName, setBusinessName] = useState('')
  const [description, setDescription] = useState('')
  const [address, setAddress] = useState('')
  const [cityId, setCityId] = useState('')
  const [phone, setPhone] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [bankName, setBankName] = useState('')
  const [bankAccountNumber, setBankAccountNumber] = useState('')
  const [bankAccountName, setBankAccountName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)

  useEffect(() => {
    listCities(supabase).then(setCities)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setWarning(null)
    try {
      const { merchant, inviteWarning } = await createMerchantProfile({
        business_name: businessName,
        description,
        address,
        city_id: cityId || null,
        phone,
        contact_email: contactEmail,
        bank_name: bankName,
        bank_account_number: bankAccountNumber,
        bank_account_name: bankAccountName,
      })
      if (inviteWarning) setWarning(`Đã tạo hồ sơ, nhưng gửi lời mời thất bại: ${inviteWarning}`)
      onCreated(merchant)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input
        required
        placeholder="Tên doanh nghiệp"
        value={businessName}
        onChange={(e) => setBusinessName(e.target.value)}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <input
        type="email"
        required
        placeholder="Email liên hệ (để gửi lời mời đăng nhập)"
        value={contactEmail}
        onChange={(e) => setContactEmail(e.target.value)}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <textarea
        placeholder="Mô tả doanh nghiệp"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={3}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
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
        <p className="mb-2 text-xs font-semibold text-dv-black">Thông tin ngân hàng để thanh toán cho người bán.</p>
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
      {warning && <p className="text-sm font-semibold text-amber-700">{warning}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="min-h-[46px] w-full rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
      >
        {submitting ? 'Đang tạo...' : 'Tạo hồ sơ người bán'}
      </button>
    </form>
  )
}
