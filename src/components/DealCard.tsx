import Link from 'next/link'
import type { DealWithRelations } from '@/lib/types'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

export function DealCard({ deal }: { deal: DealWithRelations }) {
  const cheapestTier = deal.tiers.reduce((min, t) => (t.deal_price < min.deal_price ? t : min), deal.tiers[0])
  const discountPercent = Math.round(100 - (cheapestTier.deal_price / cheapestTier.original_price) * 100)
  const image = deal.images[0]
  const remaining = deal.tiers.reduce((sum, t) => sum + (t.quantity_total - t.quantity_sold), 0)

  return (
    <Link
      href={`/deals/${deal.slug}`}
      className="group flex flex-col overflow-hidden rounded-dv-card border-2 border-dv-black bg-dv-white transition hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full bg-dv-pale-yellow">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={deal.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-dv-grey">Không có ảnh</div>
        )}
        {discountPercent > 0 && (
          <span className="absolute left-3 top-3 rounded-dv-badge bg-dv-black px-2 py-0.5 text-xl font-black text-dv-yellow">
            -{discountPercent}%
          </span>
        )}
        {remaining <= 10 && remaining > 0 && (
          <span className="absolute bottom-3 right-3 rounded-full bg-dv-red px-2 py-0.5 text-xs font-bold text-white">
            Chỉ còn {remaining} suất
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="text-xs font-semibold text-dv-grey">
          {deal.merchant?.business_name}
          {deal.city?.name ? ` · ${deal.city.name}` : ''}
        </p>
        <h3 className="line-clamp-2 text-xl leading-[1.25] font-extrabold text-dv-black group-hover:text-dv-red">
          {deal.title}
        </h3>
        <div className="flex items-baseline gap-2">
          <span className="font-black text-dv-red">
            {deal.tiers.length > 1 ? `Từ ${formatVnd(cheapestTier.deal_price)}` : formatVnd(cheapestTier.deal_price)}
          </span>
          {cheapestTier.original_price > cheapestTier.deal_price && (
            <span className="text-xs text-dv-grey line-through">{formatVnd(cheapestTier.original_price)}</span>
          )}
        </div>
        <span className="mt-2 flex min-h-[46px] items-center justify-center rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow">
          Mua ngay
        </span>
      </div>
    </Link>
  )
}
