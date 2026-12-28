'use client'

import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { RoleGate } from '@/components/RoleGate'
import { INTERNAL_ROLES } from '@/lib/deal-status-labels'

const roleLabel: Record<string, string> = {
  admin: 'Quản trị',
  sales: 'Sales',
  city_planning: 'City Planning',
  editorial: 'Editorial',
  qa: 'QA',
}

export default function InternalLayout({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth()

  return (
    <RoleGate allow={INTERNAL_ROLES}>
      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-8">
        <nav className="w-48 shrink-0 space-y-1 text-sm font-semibold">
          <p className="mb-3 text-xs font-extrabold uppercase tracking-wide text-dv-grey">
            {profile ? roleLabel[profile.role] : ''}
          </p>
          <Link href="/internal/deals" className="block rounded-dv-control px-3 py-2 text-dv-black hover:bg-dv-pale-yellow">
            Ưu đãi
          </Link>
          {(profile?.role === 'sales' || profile?.role === 'city_planning' || profile?.role === 'admin') && (
            <Link
              href="/internal/merchants/new"
              className="block rounded-dv-control px-3 py-2 text-dv-black hover:bg-dv-pale-yellow"
            >
              + Người bán mới
            </Link>
          )}
          {(profile?.role === 'sales' || profile?.role === 'admin') && (
            <Link
              href="/internal/deals/new"
              className="block rounded-dv-control px-3 py-2 text-dv-black hover:bg-dv-pale-yellow"
            >
              + Ưu đãi mới
            </Link>
          )}
        </nav>
        <main className="flex-1">{children}</main>
      </div>
    </RoleGate>
  )
}
