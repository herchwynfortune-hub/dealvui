'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { createDealWithTiers, type TierInput } from '@/lib/deal-tiers'
import { uploadDealImage } from '@/lib/storage'
import { slugify } from '@/lib/slugify'
import { listCities } from '@/lib/cities'
import { listCategories } from '@/lib/categories'
import { listAllMerchants } from '@/lib/merchants'
import { MerchantProfileForm } from '@/components/internal/MerchantProfileForm'
import type { City, Category, Merchant } from '@/lib/types'

const NEW_MERCHANT_VALUE = '__new__'

function emptyTier(): TierInput {
  return { label: '', description: '', original_price: 0, deal_price: 0, quantity_total: 10 }
}

function toDateTimeLocal(date: Date): string {
  return date.toISOString().slice(0, 16)
}

export function SalesDealForm() {
  const supabase = createClient()
  const router = useRouter()
  const { session } = useAuth()

  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [cities, setCities] = useState<City[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [merchantId, setMerchantId] = useState('')
  const [showNewMerchant, setShowNewMerchant] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [terms, setTerms] = useState('')
  const [finePrint, setFinePrint] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [cityId, setCityId] = useState('')
  const [commissionPercent, setCommissionPercent] = useState(20)
  const [startsAt, setStartsAt] = useState(toDateTimeLocal(new Date()))
  const [endsAt, setEndsAt] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [tiers, setTiers] = useState<TierInput[]>([emptyTier()])

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function reloadMerchants() {
    setMerchants(await listAllMerchants(supabase))
  }

  useEffect(() => {
    listCities(supabase).then(setCities)
    listCategories(supabase).then(setCategories)
    reloadMerchants()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function updateTier(index: number, patch: Partial<TierInput>) {
    setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, ...patch } : t)))
  }

  function addTier() {
    setTiers((prev) => [...prev, emptyTier()])
  }

  function removeTier(index: number) {
    setTiers((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !session) return
    setUploading(true)
    try {
      const url = await uploadDealImage(supabase, session.user.id, file)
      setImages((prev) => [...prev, url])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tải ảnh thất bại')
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    if (!merchantId || merchantId === NEW_MERCHANT_VALUE) {
      setError('Vui lòng chọn người bán')
      return
    }
    if (tiers.length === 0) {
      setError('Cần ít nhất một lựa chọn giá')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const deal = await createDealWithTiers(
        supabase,
        {
          merchant_id: merchantId,
          category_id: categoryId || null,
          city_id: cityId || null,
          title,
          slug: slugify(title),
          description,
          terms,
          fine_print: finePrint,
          images,
          commission_percent: commissionPercent,
          starts_at: new Date(startsAt).toISOString(),
          ends_at: new Date(endsAt).toISOString(),
        },
        tiers,
        session.user.id,
      )
      router.push(`/internal/deals/${deal.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-xs font-semibold text-dv-grey">Người bán</label>
        <select
          value={showNewMerchant ? NEW_MERCHANT_VALUE : merchantId}
          onChange={(e) => {
            if (e.target.value === NEW_MERCHANT_VALUE) {
              setShowNewMerchant(true)
            } else {
              setShowNewMerchant(false)
              setMerchantId(e.target.value)
            }
          }}
          className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        >
          <option value="">Chọn người bán</option>
          {merchants.map((m) => (
            <option key={m.id} value={m.id}>
              {m.business_name}
            </option>
          ))}
          <option value={NEW_MERCHANT_VALUE}>+ Thêm người bán mới</option>
        </select>
      </div>

      {showNewMerchant && (
        <div className="rounded-dv-control border-2 border-dv-black/15 p-4">
          <MerchantProfileForm
            onCreated={async (merchant) => {
              await reloadMerchants()
              setMerchantId(merchant.id)
              setShowNewMerchant(false)
            }}
          />
        </div>
      )}

      <input
        required
        placeholder="Tiêu đề ưu đãi"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <textarea
        placeholder="Mô tả"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={4}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <textarea
        placeholder="Điều khoản sử dụng"
        value={terms}
        onChange={(e) => setTerms(e.target.value)}
        rows={2}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <textarea
        placeholder="Lưu ý thêm"
        value={finePrint}
        onChange={(e) => setFinePrint(e.target.value)}
        rows={2}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />

      <div className="grid grid-cols-2 gap-3">
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        >
          <option value="">Danh mục</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={cityId}
          onChange={(e) => setCityId(e.target.value)}
          className="rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        >
          <option value="">Thành phố</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-dv-grey">Hoa hồng (%)</label>
        <input
          type="number"
          min={0}
          max={100}
          step={0.5}
          value={commissionPercent}
          onChange={(e) => setCommissionPercent(Number(e.target.value))}
          className="w-32 rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-dv-grey">Bắt đầu</label>
          <input
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-dv-grey">Kết thúc</label>
          <input
            type="datetime-local"
            required
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-dv-grey">Hình ảnh</label>
        <input type="file" accept="image/*" onChange={handleImageChange} disabled={uploading} className="block" />
        {images.length > 0 && (
          <div className="mt-2 flex gap-2">
            {images.map((url) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={url} src={url} alt="" className="h-16 w-16 rounded object-cover" />
            ))}
          </div>
        )}
      </div>

      <div className="rounded-dv-control border-2 border-dv-black/15 p-4">
        <div className="mb-3 flex items-center justify-between">
          <label className="text-sm font-extrabold text-dv-black">Lựa chọn giá (ví dụ: 2 phần / 4 phần / 6 phần)</label>
          <button
            type="button"
            onClick={addTier}
            className="rounded-dv-control bg-dv-pale-yellow px-3 py-1 text-sm font-semibold text-dv-black"
          >
            + Thêm lựa chọn
          </button>
        </div>
        <div className="space-y-3">
          {tiers.map((tier, index) => (
            <div key={index} className="rounded-dv-control bg-dv-pale-yellow/60 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-extrabold text-dv-black">Lựa chọn {index + 1}</span>
                {tiers.length > 1 && (
                  <button type="button" onClick={() => removeTier(index)} className="text-xs font-semibold text-dv-red">
                    Xóa
                  </button>
                )}
              </div>
              <input
                required
                placeholder="Tên lựa chọn (vd: 2 phần ăn)"
                value={tier.label}
                onChange={(e) => updateTier(index, { label: e.target.value })}
                className="mb-2 w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
              />
              <input
                placeholder="Mô tả lựa chọn này gồm những gì"
                value={tier.description}
                onChange={(e) => updateTier(index, { description: e.target.value })}
                className="mb-2 w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
              />
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs font-semibold text-dv-grey">Giá gốc (đ)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={tier.original_price}
                    onChange={(e) => updateTier(index, { original_price: Number(e.target.value) })}
                    className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-dv-grey">Giá ưu đãi (đ)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={tier.deal_price}
                    onChange={(e) => updateTier(index, { deal_price: Number(e.target.value) })}
                    className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-dv-grey">Số lượng</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={tier.quantity_total}
                    onChange={(e) => updateTier(index, { quantity_total: Number(e.target.value) })}
                    className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {error && <p className="text-sm font-semibold text-dv-red">{error}</p>}

      <button
        type="submit"
        disabled={submitting || uploading}
        className="min-h-[46px] w-full rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
      >
        {submitting ? 'Đang lưu...' : 'Lưu nháp'}
      </button>
    </form>
  )
}
