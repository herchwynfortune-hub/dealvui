'use client'

import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { Logo } from '@/components/Logo'

export function NavBar() {
  const { session, profile, signOut } = useAuth()
  const { items } = useCart()
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0)

  return (
    <header className="bg-dv-black">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link href="/" className="shrink-0">
          <Logo />
        </Link>

        <nav className="hidden flex-1 items-center gap-4 text-sm font-semibold sm:flex">
          <Link href="/search" className="text-dv-pale-yellow hover:text-dv-yellow">
            Khám phá ưu đãi
          </Link>
          {profile?.role === 'merchant' && (
            <Link href="/merchant/dashboard" className="text-dv-pale-yellow hover:text-dv-yellow">
              Kênh người bán
            </Link>
          )}
          {profile && ['admin', 'sales', 'city_planning', 'editorial', 'qa'].includes(profile.role) && (
            <Link href="/internal/deals" className="text-dv-pale-yellow hover:text-dv-yellow">
              Nội bộ
            </Link>
          )}
        </nav>
        <div className="flex-1 sm:hidden" />

        <Link href="/cart" className="relative shrink-0 text-sm font-semibold text-dv-pale-yellow hover:text-dv-yellow">
          Giỏ hàng
          {itemCount > 0 && (
            <span className="absolute -right-3 -top-2 rounded-full bg-dv-red px-1.5 text-xs font-bold text-white">
              {itemCount}
            </span>
          )}
        </Link>

        {session ? (
          <div className="hidden shrink-0 items-center gap-3 text-sm font-semibold sm:flex">
            <Link href="/account/vouchers" className="text-dv-pale-yellow hover:text-dv-yellow">
              Voucher của tôi
            </Link>
            <button onClick={() => signOut()} className="text-dv-grey hover:text-dv-yellow">
              Đăng xuất
            </button>
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-3 text-sm font-semibold">
            <Link href="/login" className="hidden text-dv-pale-yellow hover:text-dv-yellow sm:inline">
              Đăng nhập
            </Link>
            <Link
              href="/signup"
              className="rounded-dv-control bg-dv-yellow px-3 py-1.5 font-extrabold text-dv-black hover:bg-dv-pale-yellow"
            >
              Đăng ký
            </Link>
          </div>
        )}
      </div>
    </header>
  )
}
