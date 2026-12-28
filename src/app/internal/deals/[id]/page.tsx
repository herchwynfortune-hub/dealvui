'use client'

import { useEffect, useState, useCallback, use } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { getDealById, updateDraftDeal } from '@/lib/deals'
import {
  submitToCityPlanning,
  cityPlanningApprove,
  cityPlanningReject,
  editorialSaveDraft,
  editorialSubmitToQA,
  qaApprove,
  qaReject,
  scheduleDeal,
  type TransitionResult,
} from '@/lib/deal-pipeline'
import { listStageEvents, type DealStageEventWithActor } from '@/lib/deal-stage-events'
import { DEAL_STATUS_LABEL } from '@/lib/deal-status-labels'
import type { DealWithRelations } from '@/lib/types'

function formatVnd(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

export default function InternalDealDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { profile, session } = useAuth()
  const supabase = createClient()
  const router = useRouter()

  const [deal, setDeal] = useState<DealWithRelations | null>(null)
  const [events, setEvents] = useState<DealStageEventWithActor[]>([])
  const [lastEditedByName, setLastEditedByName] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [conflict, setConflict] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const d = await getDealById(supabase, id)
    setDeal(d)
    setEvents(await listStageEvents(supabase, id))
    if (d?.last_edited_by) {
      const { data } = await supabase.from('profiles').select('full_name').eq('id', d.last_edited_by).single()
      setLastEditedByName(data?.full_name ?? null)
    }
    setConflict(false)
    setLoading(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  function handleResult(result: TransitionResult) {
    if (result.conflict) {
      setConflict(true)
      return
    }
    load()
  }

  async function withBusy(fn: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <p className="text-dv-grey">Đang tải...</p>
  if (!deal) return <p className="text-dv-grey">Không tìm thấy ưu đãi.</p>
  if (!profile || !session) return null

  const canAct = {
    sales: deal.status === 'draft' && (profile.role === 'sales' || profile.role === 'admin'),
    cityPlanningReview: deal.status === 'pending_city_planning' && (profile.role === 'city_planning' || profile.role === 'admin'),
    editorial: deal.status === 'pending_editorial' && (profile.role === 'editorial' || profile.role === 'admin'),
    qa: deal.status === 'pending_qa' && (profile.role === 'qa' || profile.role === 'admin'),
    cityPlanningSchedule: deal.status === 'pending_scheduling' && (profile.role === 'city_planning' || profile.role === 'admin'),
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-sm font-semibold text-dv-grey">
          {deal.merchant?.business_name}
          {deal.city?.name ? ` · ${deal.city.name}` : ''}
          {deal.category?.name ? ` · ${deal.category.name}` : ''}
        </p>
        <h1 className="text-2xl font-black text-dv-black">{deal.title}</h1>
        <p className="mt-1 text-xs text-dv-grey">
          {DEAL_STATUS_LABEL[deal.status]} · Sửa lần cuối bởi {lastEditedByName ?? 'chưa rõ'} lúc{' '}
          {new Date(deal.updated_at).toLocaleString('vi-VN')}
        </p>
      </div>

      {conflict && (
        <div className="rounded-dv-control bg-amber-50 p-3 text-sm font-semibold text-amber-800">
          Ưu đãi này vừa được chỉnh sửa bởi người khác. Vui lòng tải lại để tiếp tục.
          <button onClick={() => load()} className="ml-2 underline">
            Tải lại
          </button>
        </div>
      )}
      {error && <p className="text-sm font-semibold text-dv-red">{error}</p>}

      <section className="rounded-dv-control border-2 border-dv-black/15 p-4">
        <h2 className="mb-2 text-sm font-extrabold text-dv-black">Lựa chọn giá</h2>
        <div className="space-y-1">
          {deal.tiers.map((tier) => (
            <div key={tier.id} className="flex items-center justify-between text-sm">
              <span className="text-dv-black">{tier.label}</span>
              <span className="text-dv-grey">
                {formatVnd(tier.deal_price)} ({formatVnd(tier.original_price)}) · {tier.quantity_sold}/{tier.quantity_total}
              </span>
            </div>
          ))}
        </div>
        {deal.commission_percent != null && (
          <p className="mt-2 text-xs font-semibold text-dv-grey">Hoa hồng: {deal.commission_percent}%</p>
        )}
      </section>

      {canAct.sales && (
        <SalesDraftPanel
          deal={deal}
          busy={busy}
          onSave={(input) =>
            withBusy(async () => {
              await updateDraftDeal(supabase, deal.id, input)
              await load()
            })
          }
          onSubmit={() =>
            withBusy(async () => handleResult(await submitToCityPlanning(supabase, deal.id, deal.updated_at, session.user.id)))
          }
        />
      )}

      {canAct.cityPlanningReview && (
        <ApproveRejectPanel
          busy={busy}
          approveLabel="Duyệt, chuyển cho Editorial"
          onApprove={() => withBusy(async () => handleResult(await cityPlanningApprove(supabase, deal.id, deal.updated_at, session.user.id)))}
          onReject={(reason) =>
            withBusy(async () => handleResult(await cityPlanningReject(supabase, deal.id, deal.updated_at, session.user.id, reason)))
          }
        />
      )}

      {canAct.editorial && (
        <EditorialPanel
          deal={deal}
          busy={busy}
          onSaveDraft={(copy) =>
            withBusy(async () => handleResult(await editorialSaveDraft(supabase, deal.id, deal.updated_at, copy)))
          }
          onSubmit={() =>
            withBusy(async () => handleResult(await editorialSubmitToQA(supabase, deal.id, deal.updated_at, session.user.id)))
          }
        />
      )}

      {canAct.qa && (
        <ApproveRejectPanel
          busy={busy}
          approveLabel="Duyệt, chuyển cho City Planning lên lịch"
          onApprove={() => withBusy(async () => handleResult(await qaApprove(supabase, deal.id, deal.updated_at, session.user.id)))}
          onReject={(reason) => withBusy(async () => handleResult(await qaReject(supabase, deal.id, deal.updated_at, session.user.id, reason)))}
        />
      )}

      {canAct.cityPlanningSchedule && (
        <SchedulePanel
          busy={busy}
          onSchedule={(scheduledDate, rank) =>
            withBusy(async () =>
              handleResult(await scheduleDeal(supabase, deal.id, deal.updated_at, session.user.id, scheduledDate, rank)),
            )
          }
        />
      )}

      <section>
        <h2 className="mb-2 text-sm font-extrabold text-dv-black">Lịch sử</h2>
        <div className="space-y-2">
          {events.length === 0 && <p className="text-sm text-dv-grey">Chưa có hoạt động nào.</p>}
          {events.map((ev) => (
            <div key={ev.id} className="text-xs text-dv-grey">
              {ev.actor?.full_name ?? 'Không rõ'}: {DEAL_STATUS_LABEL[ev.from_status]} → {DEAL_STATUS_LABEL[ev.to_status]}
              {ev.reason ? ` — "${ev.reason}"` : ''} ({new Date(ev.created_at).toLocaleString('vi-VN')})
            </div>
          ))}
        </div>
      </section>

      <button onClick={() => router.push('/internal/deals')} className="text-sm font-semibold text-dv-red hover:underline">
        ← Quay lại danh sách
      </button>
    </div>
  )
}

function SalesDraftPanel({
  deal,
  busy,
  onSave,
  onSubmit,
}: {
  deal: DealWithRelations
  busy: boolean
  onSave: (input: { title: string; description: string; terms: string; fine_print: string; commission_percent: number | null }) => void
  onSubmit: () => void
}) {
  const [title, setTitle] = useState(deal.title)
  const [description, setDescription] = useState(deal.description ?? '')
  const [terms, setTerms] = useState(deal.terms ?? '')
  const [finePrint, setFinePrint] = useState(deal.fine_print ?? '')
  const [commission, setCommission] = useState(deal.commission_percent ?? 0)

  return (
    <section className="space-y-3 rounded-dv-control border-2 border-dv-black p-4">
      <h2 className="text-sm font-extrabold text-dv-black">Sales — Chỉnh sửa nội dung</h2>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={3}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <textarea
        value={terms}
        onChange={(e) => setTerms(e.target.value)}
        rows={2}
        placeholder="Điều khoản sử dụng"
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <textarea
        value={finePrint}
        onChange={(e) => setFinePrint(e.target.value)}
        rows={2}
        placeholder="Lưu ý thêm"
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <div>
        <label className="text-xs font-semibold text-dv-grey">Hoa hồng (%)</label>
        <input
          type="number"
          min={0}
          max={100}
          value={commission}
          onChange={(e) => setCommission(Number(e.target.value))}
          className="w-32 rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />
      </div>
      <div className="flex gap-2">
        <button
          disabled={busy}
          onClick={() => onSave({ title, description, terms, fine_print: finePrint, commission_percent: commission })}
          className="min-h-[46px] flex-1 rounded-dv-control border-2 border-dv-black text-[17px] font-extrabold text-dv-black hover:bg-dv-pale-yellow disabled:opacity-50"
        >
          Lưu thay đổi
        </button>
        <button
          disabled={busy}
          onClick={onSubmit}
          className="min-h-[46px] flex-1 rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
        >
          Gửi City Planning
        </button>
      </div>
    </section>
  )
}

function ApproveRejectPanel({
  busy,
  approveLabel,
  onApprove,
  onReject,
}: {
  busy: boolean
  approveLabel: string
  onApprove: () => void
  onReject: (reason: string) => void
}) {
  const [reason, setReason] = useState('')

  return (
    <section className="space-y-3 rounded-dv-control border-2 border-dv-black p-4">
      <button
        disabled={busy}
        onClick={onApprove}
        className="min-h-[46px] w-full rounded-dv-control bg-green-600 text-[17px] font-extrabold text-white hover:bg-green-700 disabled:opacity-50"
      >
        {approveLabel}
      </button>
      <div className="flex gap-2">
        <input
          placeholder="Lý do từ chối"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="flex-1 rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
        />
        <button
          disabled={busy || !reason}
          onClick={() => onReject(reason)}
          className="rounded-dv-control bg-dv-red px-4 py-2 font-extrabold text-white hover:bg-dv-red/85 disabled:opacity-50"
        >
          Từ chối
        </button>
      </div>
    </section>
  )
}

function EditorialPanel({
  deal,
  busy,
  onSaveDraft,
  onSubmit,
}: {
  deal: DealWithRelations
  busy: boolean
  onSaveDraft: (copy: { title: string; description: string; terms: string; fine_print: string }) => void
  onSubmit: () => void
}) {
  const [title, setTitle] = useState(deal.title)
  const [description, setDescription] = useState(deal.description ?? '')
  const [terms, setTerms] = useState(deal.terms ?? '')
  const [finePrint, setFinePrint] = useState(deal.fine_print ?? '')

  const copy = { title, description, terms, fine_print: finePrint }

  return (
    <section className="space-y-3 rounded-dv-control border-2 border-dv-black p-4">
      <h2 className="text-sm font-extrabold text-dv-black">Editorial — Viết bài</h2>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={4}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <textarea
        value={terms}
        onChange={(e) => setTerms(e.target.value)}
        rows={2}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <textarea
        value={finePrint}
        onChange={(e) => setFinePrint(e.target.value)}
        rows={2}
        className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
      />
      <div className="flex gap-2">
        <button
          disabled={busy}
          onClick={() => onSaveDraft(copy)}
          className="min-h-[46px] flex-1 rounded-dv-control border-2 border-dv-black text-[17px] font-extrabold text-dv-black hover:bg-dv-pale-yellow disabled:opacity-50"
        >
          Lưu nháp
        </button>
        <button
          disabled={busy}
          onClick={onSubmit}
          className="min-h-[46px] flex-1 rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
        >
          Gửi QA
        </button>
      </div>
    </section>
  )
}

function SchedulePanel({ busy, onSchedule }: { busy: boolean; onSchedule: (scheduledDate: string, rank: number) => void }) {
  const [scheduledDate, setScheduledDate] = useState('')
  const [rank, setRank] = useState(1)

  return (
    <section className="space-y-3 rounded-dv-control border-2 border-dv-black p-4">
      <h2 className="text-sm font-extrabold text-dv-black">City Planning — Lên lịch</h2>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-dv-grey">Ngày lên lịch</label>
          <input
            type="date"
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-dv-grey">Vị trí (1=Main, 2=Sub Main, 3=Lower Main...)</label>
          <input
            type="number"
            min={1}
            value={rank}
            onChange={(e) => setRank(Number(e.target.value))}
            className="w-full rounded-dv-control border-2 border-dv-black/15 px-3 py-2"
          />
        </div>
      </div>
      <button
        disabled={busy || !scheduledDate}
        onClick={() => onSchedule(scheduledDate, rank)}
        className="min-h-[46px] w-full rounded-dv-control bg-dv-black text-[17px] font-extrabold text-dv-yellow hover:bg-dv-black/85 disabled:opacity-50"
      >
        Lên lịch
      </button>
    </section>
  )
}
