import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getDealBySlug } from '@/lib/deals'
import { listDealReviews } from '@/lib/reviews'
import { AddToCartForm } from '@/components/AddToCartForm'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

export default async function DealDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = await createClient()
  const deal = await getDealBySlug(supabase, slug)
  if (!deal) notFound()

  const reviews = await listDealReviews(supabase, deal.id)
  const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null

  const cheapestTier = deal.tiers.reduce((min, t) => (t.deal_price < min.deal_price ? t : min), deal.tiers[0])
  const totalSold = deal.tiers.reduce((sum, t) => sum + t.quantity_sold, 0)
  const totalCapacity = deal.tiers.reduce((sum, t) => sum + t.quantity_total, 0)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="aspect-[4/3] w-full overflow-hidden rounded-dv-card border-2 border-dv-black bg-dv-pale-yellow">
          {deal.images[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={deal.images[0]} alt={deal.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-dv-grey">Không có ảnh</div>
          )}
        </div>

        <div>
          <p className="text-sm font-semibold text-dv-grey">
            {deal.merchant?.business_name}
            {deal.city?.name ? ` · ${deal.city.name}` : ''}
            {deal.category?.name ? ` · ${deal.category.name}` : ''}
          </p>
          <h1 className="mt-1 text-[32px] font-black tracking-[-0.03em] leading-[1.15] text-dv-black">{deal.title}</h1>

          {avgRating !== null && (
            <p className="mt-2 text-sm font-semibold text-dv-black">
              ★ {avgRating.toFixed(1)} ({reviews.length} đánh giá)
            </p>
          )}

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-black text-dv-red">
              {deal.tiers.length > 1 ? `Từ ${formatVnd(cheapestTier.deal_price)}` : formatVnd(cheapestTier.deal_price)}
            </span>
            {cheapestTier.original_price > cheapestTier.deal_price && (
              <span className="text-lg text-dv-grey line-through">{formatVnd(cheapestTier.original_price)}</span>
            )}
          </div>

          <p className="mt-1 text-sm text-dv-grey">
            Đã bán {totalSold}/{totalCapacity}
          </p>

          <div className="mt-6">
            <AddToCartForm deal={deal} />
          </div>
        </div>
      </div>

      {deal.description && (
        <section className="mt-10">
          <h2 className="mb-2 text-lg font-extrabold text-dv-black">Mô tả</h2>
          <p className="whitespace-pre-line text-dv-black/80">{deal.description}</p>
        </section>
      )}

      {deal.terms && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-extrabold text-dv-black">Điều khoản sử dụng</h2>
          <p className="whitespace-pre-line text-dv-black/80">{deal.terms}</p>
        </section>
      )}

      {deal.fine_print && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-extrabold text-dv-grey">Lưu ý</h2>
          <p className="whitespace-pre-line text-xs text-dv-grey">{deal.fine_print}</p>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-extrabold text-dv-black">Đánh giá</h2>
          <div className="space-y-3">
            {reviews.map((review) => (
              <div key={review.id} className="rounded-dv-control border-2 border-dv-black/15 p-3">
                <p className="text-sm font-semibold text-dv-black">{'★'.repeat(review.rating)}</p>
                {review.comment && <p className="mt-1 text-sm text-dv-black/80">{review.comment}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
