'use client'

import { useAuth } from '@/contexts/AuthContext'
import { SalesDealForm } from '@/components/internal/SalesDealForm'

export default function NewInternalDealPage() {
  const { profile, loading } = useAuth()

  if (loading) return null
  if (profile?.role !== 'sales' && profile?.role !== 'admin') {
    return <p className="text-dv-grey">Chỉ Sales mới có thể tạo ưu đãi mới.</p>
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Tạo ưu đãi mới</h1>
      <SalesDealForm />
    </div>
  )
}
