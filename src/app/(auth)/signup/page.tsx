'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import type { Role } from '@/lib/types'

export default function SignupPage() {
  const { signUp } = useAuth()
  const router = useRouter()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('customer')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const { error } = await signUp(email, password, fullName, role)
    setSubmitting(false)
    if (error) return setError(error)
    setDone(true)
  }

  if (done) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <h1 className="mb-2 text-xl font-extrabold text-dv-black">Kiểm tra email của bạn</h1>
        <p className="text-dv-grey">Chúng tôi đã gửi một liên kết xác nhận đến {email}.</p>
        <button onClick={() => router.push('/login')} className="mt-6 font-semibold text-dv-red hover:underline">
          Đến trang đăng nhập
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-6 text-xl font-extrabold text-dv-black">Đăng ký</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex rounded-dv-control border-2 border-dv-black/15 p-1 text-sm font-semibold">
          <button
            type="button"
            onClick={() => setRole('customer')}
            className={`flex-1 rounded-dv-badge py-1.5 ${role === 'customer' ? 'bg-dv-black text-dv-yellow' : 'text-dv-grey'}`}
          >
            Khách hàng
          </button>
          <button
            type="button"
            onClick={() => setRole('merchant')}
            className={`flex-1 rounded-dv-badge py-1.5 ${role === 'merchant' ? 'bg-dv-black text-dv-yellow' : 'text-dv-grey'}`}
          >
            Người bán
          </button>
        </div>
        <input
          required
          placeholder="Họ và tên"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Mật khẩu"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />
        {error && <p className="text-sm font-semibold text-dv-red">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="min-h-[46px] w-full rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
        >
          {submitting ? 'Đang đăng ký...' : 'Đăng ký'}
        </button>
      </form>
      <p className="mt-4 text-sm text-dv-grey">
        Đã có tài khoản?{' '}
        <Link href="/login" className="font-semibold text-dv-red hover:underline">
          Đăng nhập
        </Link>
      </p>
    </div>
  )
}
