import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getOwnMerchant } from '@/lib/merchants'
import { DealForm } from '@/components/DealForm'

export default async function EditDealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/merchant/deals')

  const merchant = await getOwnMerchant(supabase, user.id)
  if (!merchant) redirect('/merchant/onboarding')

  const { data: deal } = await supabase.from('deals').select('*').eq('id', id).eq('merchant_id', merchant.id).single()
  if (!deal) notFound()

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Chỉnh sửa ưu đãi</h1>
      <DealForm merchantId={merchant.id} deal={deal} />
    </div>
  )
}
