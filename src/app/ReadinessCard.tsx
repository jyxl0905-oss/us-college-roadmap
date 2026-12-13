import { useEffect, useState } from 'react'
import { ClipboardCheck, ChevronRight, PartyPopper } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import { supabase } from '../lib/supabase'
import { isDemoUser, demoStore } from '../demo/demoData'
import type { ProfileRow } from '../lib/profile'
import { loadAppRecords, type AppRecords } from './appData'
import { computeReadiness, READY_DONE_PCT, type RecLike } from './readiness'

// 📋 원서 준비도 카드 — 기록할수록 %가 올라가고, 지금 할 일 3가지를 우선순위대로 보여줌
export default function ReadinessCard({ userId, profile, records }: { userId: string; profile: ProfileRow; records?: AppRecords | null }) {
  const [own, setOwn] = useState<AppRecords | null>(null)
  const [recs, setRecs] = useState<RecLike[] | null>(null)
  const [assigned, setAssigned] = useState<number | null>(null)
  const [open, setOpen] = useState(false)
  const targetKey = profile.target_school_ids.join(',')

  useEffect(() => {
    let alive = true
    if (records === undefined) loadAppRecords(userId).then((r) => { if (alive) setOwn(r) }).catch(() => { /* 전역 안내 띠가 표시함 */ })
    const inTargets = (id: unknown) => profile.target_mode !== 'schools' || profile.target_school_ids.includes(Number(id))
    if (isDemoUser(userId)) {
      setRecs([{ status: 'agreed' }, { status: 'asked' }]) // 체험 모드: 추천서 탭의 예시 두 분과 같은 상태
      setAssigned(demoStore().applications.filter((r) => r.round && inTargets(r.school_id)).length)
    } else if (supabase) {
      supabase.from('recommenders').select('status').eq('user_id', userId).then(({ data }) => { if (alive) setRecs((data ?? []) as RecLike[]) })
      supabase.from('applications').select('school_id, round').eq('user_id', userId).then(({ data }) => {
        if (alive) setAssigned((data ?? []).filter((r) => r.round && inTargets(r.school_id)).length)
      })
    } else { setRecs([]); setAssigned(0) }
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, profile.target_mode, targetKey, records === undefined])

  const rec = records === undefined ? own : records
  if (!rec || recs === null || assigned === null) return null
  const targetCount = profile.target_mode === 'schools' ? profile.target_school_ids.length : 0
  const r = computeReadiness({ profile, rec, recommenders: recs, targetCount, assigned: Math.min(assigned, targetCount) })
  const C = 2 * Math.PI * 34

  return (
    <div className="no-print rounded-2xl border-2 border-blue-200 bg-white px-4 py-4">
      <div className="flex items-center gap-4">
        <div className="relative h-20 w-20 shrink-0" role="img" aria-label={t(`원서 준비도 ${r.pct}%`, `Application readiness ${r.pct}%`)}>
          <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
            <circle cx="40" cy="40" r="34" fill="none" strokeWidth="8" className="stroke-gray-100" />
            <circle cx="40" cy="40" r="34" fill="none" strokeWidth="8" strokeLinecap="round" className={r.ready ? 'stroke-green-600' : 'stroke-blue-600'} strokeDasharray={C} strokeDashoffset={C * (1 - r.pct / 100)} style={{ transition: 'stroke-dashoffset .5s' }} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-lg font-extrabold tabular-nums text-gray-900">{r.pct}%</span>
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-semibold text-gray-900"><ClipboardCheck size={18} strokeWidth={2} className="text-blue-600" />{t('원서 준비도', 'Application readiness')}</p>
          {r.ready ? (
            <p className="mt-1 flex items-start gap-1 text-sm font-medium text-green-800"><PartyPopper size={15} strokeWidth={2} className="mt-0.5 shrink-0" />{t('원서에 넣을 준비는 끝났어요. 이제 마감 전에 다듬기만 하면 돼요.', 'Your application materials are ready. Now just polish before the deadlines.')}</p>
          ) : (
            <p className="mt-1 text-sm leading-relaxed text-gray-600">{t(`내 원서를 채울수록 올라가요. ${READY_DONE_PCT}%를 넘으면 준비가 끝난 거예요.`, `It goes up as you fill in your application. Past ${READY_DONE_PCT}% means you’re ready.`)}</p>
          )}
        </div>
      </div>

      {r.next.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-gray-500">{t(`${r.grade}학년인 지금, 먼저 할 일`, `What to do first in grade ${r.grade}`)}</p>
          <div className="mt-1.5 flex flex-col gap-1.5">
            {r.next.map((i, n) => (
              <button key={i.key} onClick={() => navigate(i.path)} className="flex w-full items-center gap-2.5 rounded-xl bg-gray-50 px-3 py-2.5 text-left active:bg-gray-100">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">{n + 1}</span>
                <span className="min-w-0 flex-1 text-sm text-gray-800">{i.hint || i.label}</span>
                <span className="shrink-0 rounded-full bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-blue-700">+{i.gain}%</span>
                <ChevronRight size={16} className="shrink-0 text-gray-300" />
              </button>
            ))}
          </div>
        </div>
      )}

      <button onClick={() => setOpen(!open)} aria-expanded={open} className="mt-3 text-xs font-medium text-blue-600 underline">
        {open ? t('항목별 진행 접기', 'Hide the breakdown') : t('항목별 진행 보기', 'See the breakdown')}
      </button>
      {open && (
        <div className="mt-2 flex flex-col gap-2">
          {r.items.map((i) => (
            <button key={i.key} onClick={() => navigate(i.path)} className="w-full text-left">
              <span className="flex items-baseline justify-between text-xs">
                <span className="text-gray-700">{i.label}</span>
                <span className={`tabular-nums ${i.done >= 1 ? 'font-semibold text-green-700' : 'text-gray-400'}`}>{i.done >= 1 ? t('완료', 'Done') : `${Math.round(i.done * 100)}%`}</span>
              </span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-gray-100">
                <span className={`block h-full rounded-full ${i.done >= 1 ? 'bg-green-600' : 'bg-blue-600'}`} style={{ width: `${Math.round(i.done * 100)}%` }} />
              </span>
            </button>
          ))}
        </div>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-gray-400">
        {t('내 원서에 적어 둔 기록을 세어서 계산해요. 원서에 넣을 것이 얼마나 갖춰졌는지를 보여주는 숫자이고, 합격 가능성과는 관계없어요.', 'Counted from what you have recorded in your application. It shows how complete your materials are — it says nothing about admission chances.')}
      </p>
    </div>
  )
}
