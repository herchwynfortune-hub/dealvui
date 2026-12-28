'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { createDeal, updateDeal } from '@/lib/deals'
import { uploadDealImage } from '@/lib/storage'
import { slugify } from '@/lib/slugify'
import { listCities } from '@/lib/cities'
import { listCategories } from '@/lib/categories'
import type { City, Category, Deal } from '@/lib/types'

function toDateTimeLocal(iso: string): string {
  return new Date(iso).toISOString().slice(0, 16)
}

export function DealForm({ merchantId, deal }: { merchantId: string; deal?: Deal }) {
  const supabase = createClient()
  const router = useRouter()

  const [cities, setCities] = useState<City[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [title, setTitle] = useState(deal?.title ?? '')
  const [description, setDescription] = useState(deal?.description ?? '')
  const [terms, setTerms] = useState(deal?.terms ?? '')
  const [finePrint, setFinePrint] = useState(deal?.fine_print ?? '')
  const [categoryId, setCategoryId] = useState(deal?.category_id ?? '')
  const [cityId, setCityId] = useState(deal?.city_id ?? '')
  const [originalPrice, setOriginalPrice] = useState(deal?.original_price ?? 0)
  const [dealPrice, setDealPrice] = useState(deal?.deal_price ?? 0)
  const [quantityTotal, setQuantityTotal] = useState(deal?.quantity_total ?? 10)
  const [startsAt, setStartsAt] = useState(deal ? toDateTimeLocal(deal.starts_at) : '')
  const [endsAt, setEndsAt] = useState(deal ? toDateTimeLocal(deal.ends_at) : '')
  const [images, setImages] = useState<string[]>(deal?.images ?? [])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listCities(supabase).then(setCities)
    listCategories(supabase).then(setCategories)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('Not signed in')
      const url = await uploadDealImage(supabase, user.id, file)
      setImages((prev) => [...prev, url])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tải ảnh thất bại')
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const input = {
        merchant_id: merchantId,
        category_id: categoryId || null,
        city_id: cityId || null,
        title,
        slug: deal?.slug ?? slugify(title),
        description,
        terms,
        fine_print: finePrint,
        images,
        original_price: originalPrice,
        deal_price: dealPrice,
        quantity_total: quantityTotal,
        starts_at: startsAt ? new Date(startsAt).toISOString() : new Date().toISOString(),
        ends_at: new Date(endsAt).toISOString(),
      }

      if (deal) {
        await updateDeal(supabase, deal.id, input)
      } else {
        await createDeal(supabase, input)
      }
      router.push('/merchant/deals')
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

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="text-xs font-semibold text-dv-grey">Giá gốc (đ)</label>
          <input
            type="number"
            required
            min={0}
            value={originalPrice}
            onChange={(e) => setOriginalPrice(Number(e.target.value))}
            className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-dv-grey">Giá ưu đãi (đ)</label>
          <input
            type="number"
            required
            min={0}
            value={dealPrice}
            onChange={(e) => setDealPrice(Number(e.target.value))}
            className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-dv-grey">Số lượng</label>
          <input
            type="number"
            required
            min={1}
            value={quantityTotal}
            onChange={(e) => setQuantityTotal(Number(e.target.value))}
            className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
          />
        </div>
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

      {error && <p className="text-sm font-semibold text-dv-red">{error}</p>}

      <button
        type="submit"
        disabled={submitting || uploading}
        className="min-h-[46px] w-full rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
      >
        {submitting ? 'Đang lưu...' : deal ? 'Cập nhật (gửi duyệt lại)' : 'Gửi duyệt'}
      </button>
    </form>
  )
}
