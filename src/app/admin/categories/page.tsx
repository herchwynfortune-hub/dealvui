'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { listCategories } from '@/lib/categories'
import { slugify } from '@/lib/slugify'
import type { Category } from '@/lib/types'

export default function AdminCategoriesPage() {
  const { profile, loading } = useAuth()
  const supabase = createClient()
  const [categories, setCategories] = useState<Category[]>([])
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setCategories(await listCategories(supabase))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (profile?.role === 'admin') load()
  }, [profile, load])

  if (loading) return null
  if (profile?.role !== 'admin') return <p className="p-8 text-center text-dv-grey">Chỉ quản trị viên mới có quyền truy cập.</p>

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    await supabase.from('categories').insert({ name, slug: slugify(name) })
    setName('')
    await load()
    setSubmitting(false)
  }

  async function handleDelete(id: string) {
    await supabase.from('categories').delete().eq('id', id)
    await load()
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Danh mục</h1>
      <form onSubmit={handleAdd} className="mb-6 flex gap-2">
        <input
          required
          placeholder="Tên danh mục mới"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-dv-control bg-dv-black px-4 py-2 font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
        >
          Thêm
        </button>
      </form>
      <div className="space-y-2">
        {categories.map((c) => (
          <div key={c.id} className="flex items-center justify-between rounded-dv-control border-2 border-dv-black/15 p-3">
            <span className="text-dv-black">{c.name}</span>
            <button onClick={() => handleDelete(c.id)} className="text-sm font-semibold text-dv-grey hover:text-dv-red">
              Xóa
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
