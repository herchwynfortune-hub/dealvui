import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { listActiveDeals } from '@/lib/deals'
import { listCities } from '@/lib/cities'
import { listCategories } from '@/lib/categories'
import { DealCard } from '@/components/DealCard'

export default async function HomePage() {
  const supabase = await createClient()
  const [deals, cities, categories] = await Promise.all([
    listActiveDeals(supabase, { limit: 24 }),
    listCities(supabase),
    listCategories(supabase),
  ])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <section className="mb-8 rounded-dv-card bg-dv-yellow p-8 text-dv-black">
        <h1 className="text-[32px] font-black tracking-[-0.03em] leading-[1.15] sm:text-[42px]">
          Ăn ngon. Chơi vui. Giá hời.
        </h1>
        <p className="mt-2 text-base font-semibold sm:text-lg">
          Ẩm thực, làm đẹp, du lịch và nhiều hơn nữa — giảm giá đến 70%.
        </p>
      </section>

      <section className="mb-6 flex flex-wrap gap-2">
        {cities.map((city) => (
          <Link
            key={city.id}
            href={`/search?city=${city.slug}`}
            className="rounded-full bg-dv-pale-yellow px-3 py-1 text-sm font-semibold text-dv-black hover:bg-dv-yellow"
          >
            {city.name}
          </Link>
        ))}
      </section>

      <section className="mb-8 flex flex-wrap gap-2">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/search?category=${category.slug}`}
            className="rounded-full bg-dv-pale-yellow px-3 py-1 text-sm font-semibold text-dv-black hover:bg-dv-yellow"
          >
            {category.name}
          </Link>
        ))}
      </section>

      <h2 className="mb-4 text-lg font-extrabold text-dv-black">Ưu đãi nổi bật</h2>
      {deals.length === 0 ? (
        <p className="text-dv-grey">Chưa có ưu đãi nào. Quay lại sau nhé!</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {deals.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </div>
      )}
    </div>
  )
}
