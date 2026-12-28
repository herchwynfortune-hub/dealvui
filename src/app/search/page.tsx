import { createClient } from '@/lib/supabase/server'
import { listActiveDeals } from '@/lib/deals'
import { listCities } from '@/lib/cities'
import { listCategories } from '@/lib/categories'
import { DealCard } from '@/components/DealCard'
import Link from 'next/link'

interface SearchPageProps {
  searchParams: Promise<{ city?: string; category?: string; q?: string }>
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams
  const supabase = await createClient()
  const [cities, categories] = await Promise.all([listCities(supabase), listCategories(supabase)])

  const city = cities.find((c) => c.slug === params.city)
  const category = categories.find((c) => c.slug === params.category)

  const deals = await listActiveDeals(supabase, {
    cityId: city?.id,
    categoryId: category?.id,
    query: params.q,
  })

  function filterUrl(next: { city?: string; category?: string }) {
    const sp = new URLSearchParams()
    const city = next.city ?? params.city
    const category = next.category ?? params.category
    if (city) sp.set('city', city)
    if (category) sp.set('category', category)
    return `/search?${sp.toString()}`
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-4 text-xl font-extrabold text-dv-black">Khám phá ưu đãi</h1>

      <div className="mb-4 flex flex-wrap gap-2">
        <Link
          href={filterUrl({ city: undefined })}
          className={`rounded-full border-2 px-3 py-1 text-sm font-semibold ${!params.city ? 'border-dv-black bg-dv-pale-yellow text-dv-black' : 'border-dv-black/15 text-dv-black'}`}
        >
          Tất cả thành phố
        </Link>
        {cities.map((c) => (
          <Link
            key={c.id}
            href={filterUrl({ city: c.slug })}
            className={`rounded-full border-2 px-3 py-1 text-sm font-semibold ${params.city === c.slug ? 'border-dv-black bg-dv-pale-yellow text-dv-black' : 'border-dv-black/15 text-dv-black'}`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <Link
          href={filterUrl({ category: undefined })}
          className={`rounded-full px-3 py-1 text-sm font-semibold ${!params.category ? 'bg-dv-black text-dv-yellow' : 'bg-dv-pale-yellow text-dv-black'}`}
        >
          Tất cả danh mục
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={filterUrl({ category: c.slug })}
            className={`rounded-full px-3 py-1 text-sm font-semibold ${params.category === c.slug ? 'bg-dv-black text-dv-yellow' : 'bg-dv-pale-yellow text-dv-black'}`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {deals.length === 0 ? (
        <p className="text-dv-grey">Không tìm thấy ưu đãi phù hợp.</p>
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
