'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'

export default function ProfilePage() {
  const { profile, refreshProfile, session, loading } = useAuth()
  const supabase = createClient()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name)
      setPhone(profile.phone ?? '')
    }
  }, [profile])

  if (loading) return null
  if (!session || !profile) return <p className="p-8 text-center text-dv-grey">Vui lòng đăng nhập.</p>

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('profiles').update({ full_name: fullName, phone }).eq('id', profile!.id)
    await refreshProfile()
    setSaving(false)
    setSaved(true)
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-8">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Hồ sơ của tôi</h1>
      <form onSubmit={handleSave} className="space-y-4">
        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Họ và tên"
          className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Số điện thoại"
          className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />
        <button
          type="submit"
          disabled={saving}
          className="min-h-[46px] w-full rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
        >
          {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
        </button>
        {saved && <p className="text-center text-sm text-green-600">Đã lưu.</p>}
      </form>
    </div>
  )
}
