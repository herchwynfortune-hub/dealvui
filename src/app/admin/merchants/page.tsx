'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { listPendingMerchants, setMerchantStatus } from '@/lib/merchants'
import type { Merchant } from '@/lib/types'

export default function AdminMerchantsPage() {
  const { profile, loading } = useAuth()
  const supabase = createClient()
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setMerchants(await listPendingMerchants(supabase))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (profile?.role === 'admin') load()
  }, [profile, load])

  if (loading) return null
  if (profile?.role !== 'admin') return <p className="p-8 text-center text-dv-grey">Chỉ quản trị viên mới có quyền truy cập.</p>

  async function handleSetStatus(id: string, status: 'approved' | 'suspended') {
    setBusyId(id)
    await setMerchantStatus(supabase, id, status)
    await load()
    setBusyId(null)
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Duyệt người bán</h1>
      {merchants.length === 0 ? (
        <p className="text-dv-grey">Không có người bán nào đang chờ duyệt.</p>
      ) : (
        <div className="space-y-3">
          {merchants.map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-dv-control border-2 border-dv-black/15 p-4">
              <div>
                <p className="font-bold text-dv-black">{m.business_name}</p>
                <p className="text-sm text-dv-grey">{m.phone}</p>
                <p className="text-sm text-dv-grey">{m.address}</p>
              </div>
              <button
                onClick={() => handleSetStatus(m.id, 'approved')}
                disabled={busyId === m.id}
                className="rounded-dv-control bg-green-600 px-3 py-1.5 text-sm font-extrabold text-white hover:bg-green-700 disabled:opacity-50"
              >
                Duyệt
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
