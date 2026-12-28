import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getOwnMerchant } from '@/lib/merchants'
import { DealForm } from '@/components/DealForm'

export default async function NewDealPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/merchant/deals/new')

  const merchant = await getOwnMerchant(supabase, user.id)
  if (!merchant) redirect('/merchant/onboarding')

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Tạo ưu đãi mới</h1>
      <DealForm merchantId={merchant.id} />
    </div>
  )
}
