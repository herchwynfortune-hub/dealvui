import { redirect } from 'next/navigation'

// Deal approval now lives in the unified internal pipeline dashboard --
// the old approve/reject UI here depended on status values ('pending_review')
// that no longer exist.
export default function AdminDealsRedirect() {
  redirect('/internal/deals')
}
