'use client'

import type { ReactNode } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import type { Role } from '@/lib/types'

/** UI-only convenience: hides a section while auth is loading or the
 * profile doesn't have an allowed role. This is NOT the authorization
 * boundary -- every actual data read/write for that section must still be
 * enforced by RLS, since this component only controls what renders. */
export function RoleGate({ allow, children }: { allow: Role[]; children: ReactNode }) {
  const { profile, loading } = useAuth()

  if (loading) return <p className="p-8 text-center text-dv-grey">Đang tải...</p>
  if (!profile || !allow.includes(profile.role)) {
    return <p className="p-8 text-center text-dv-grey">Bạn không có quyền truy cập trang này.</p>
  }
  return <>{children}</>
}
