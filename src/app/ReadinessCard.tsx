import { useEffect, useState } from 'react'
import { ClipboardCheck, ChevronRight, PartyPopper, Sparkles, Target } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import { supabase } from '../lib/supabase'
import { isDemoUser, demoStore } from '../demo/demoData'
import type { ProfileRow } from '../lib/profile'
import { loadAppRecords, type AppRecords } from './appData'
import { computeReadiness, READY_DONE_PCT, type RecLike, type ReadyResult } from './readiness'

// 원서 준비도 계산에 필요한 기록을 불러와 결과를 돌려줌 (불러오는 중이면 null). records를 넘기면 그걸 그대로 씀
export function useReadiness(userId: string, profile: ProfileRow, records?: AppRecords | null): ReadyResult | null {
  const [own, setOwn] = useState<AppRecords | null>(null)
  const [recs, setRecs] = useState<RecLike[] | null>(null)
  const [assigned, setAssigned] = useState<number | null>(null)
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
  return computeReadiness({ profile, rec, recommenders: recs, targetCount, assigned: Math.min(assigned, targetCount) })
}

// 📋 원서 준비도 카드 — 기록할수록 %가 올라가고, 지금 할 일 3가지를 우선순위대로 보여줌
// 원서 준비도가 나오기 전에 가입한 사용자에게만 '새 기능' 안내를 한 번 보여줌 (닫으면 이 브라우저에서 다시 안 뜸)
const INTRO_SINCE = '2026-12-14' // 이 날짜 전에 가입한 계정 = 기존 사용자
const INTRO_KEY = 'readiness_intro_seen'
function useReadinessIntro(enabled: boolean): [boolean, () => void] {
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!enabled || localStorage.getItem(INTRO_KEY)) return
    // 개발 전용: 주소에 ?introtest 를 붙이면 안내 모양 확인 (프로덕션 빌드에서 제거됨)
    if (import.meta.env.DEV && window.location.search.includes('introtest')) { setShow(true); return }
    if (!supabase) return
    let alive = true
    supabase.auth.getSession().then(({ data }) => {
      const created = data.session?.user?.created_at
      if (alive && created && created < INTRO_SINCE) setShow(true)
    }, () => { /* 안내만 생략 */ })
    return () => { alive = false }
  }, [enabled])
  const dismiss = () => { localStorage.setItem(INTRO_KEY, '1'); setShow(false) }
  return [show, dismiss]
}

// compact: 대시보드 맨 위 줄용 — 할 일 줄을 낮추고 안내문을 짧게
// onToggle: 항목별 진행을 펼치거나 접기 직전에 알림 (대시보드가 옆 칸 높이를 그대로 두는 데 씀)
export default function ReadinessCard({ r, intro = false, compact = false, onToggle }: { r: ReadyResult | null; intro?: boolean; compact?: boolean; onToggle?: (open: boolean) => void }) {
  const [open, setOpen] = useState(false)
  const [showIntro, dismissIntro] = useReadinessIntro(intro)
  if (!r) return null
  const C = 2 * Math.PI * 34

  return (
    <div className="no-print flex flex-col rounded-2xl border-2 border-blue-200 bg-white px-4 py-4">
      {showIntro && (
        <div data-readiness-intro className="mb-3 rounded-xl bg-blue-50 px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-blue-900"><Sparkles size={15} strokeWidth={2} />{t('새로 생긴 기능이에요', 'This is new')}</p>
          <p className="mt-1 text-xs leading-relaxed text-blue-900/80">
            {t('내 원서에 적어 둔 기록을 보고, 원서 준비가 얼마나 됐는지와 지금 먼저 할 일을 알려줘요. 빠뜨리는 것 없이 더 꼼꼼하게 준비할 수 있게 도와줘요. 전에 보던 6축 밸런스와 체크리스트는 아래에 그대로 있어요.', 'It reads what you’ve recorded in My App and shows how ready your application is and what to do first, so nothing gets missed. Your 6-axis balance and checklist are still below.')}
          </p>
          <button onClick={dismissIntro} className="mt-2 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white active:bg-blue-700">{t('알겠어요', 'Got it')}</button>
        </div>
      )}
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

      {/* 11학년 여름방학(또는 12학년)인데 목표 학교가 없으면 먼저 고르도록 안내 */}
      {r.pickSchools && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-900"><Target size={16} strokeWidth={2} />
            {r.pickSchools === 'summer11' ? t('11학년 여름방학이에요. 지원할 학교를 정할 때예요', 'It’s the summer after 11th grade — time to choose your schools') : t('아직 목표 학교가 없어요. 지금 정해야 해요', 'You have no target schools yet — choose them now')}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-amber-900/80">
            {t('학교가 정해져야 학교별 에세이, 지원 방식(ED·EA·RD), 마감 일정을 준비할 수 있어요.', 'Supplemental essays, application rounds (ED / EA / RD) and deadlines all depend on your school list.')}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={() => navigate('/schools')} className="rounded-lg bg-amber-600 px-3 py-2 text-sm font-semibold text-white active:bg-amber-700">{t('목표 학교 고르기', 'Choose target schools')}</button>
            <button onClick={() => navigate('/targets')} className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-semibold text-amber-900 active:bg-amber-100">{t('AI 추천 받아 보기', 'Try AI suggestions')}</button>
            <button onClick={() => navigate('/guide/apply?tab=rank')} className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-semibold text-amber-900 active:bg-amber-100">{t('지원 계획 세워 보기', 'Build an application plan')}</button>
          </div>
        </div>
      )}

      {r.next.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-gray-500">{r.gradeKnown ? t(`${r.grade}학년인 지금, 먼저 할 일`, `What to do first in grade ${r.grade}`) : t('지금 먼저 할 일', 'What to do first')}</p>
          <div className="mt-1.5 flex flex-col gap-1.5">
            {r.next.map((i, n) => (
              <button key={i.key} onClick={() => navigate(i.path)} className={`flex w-full items-center gap-2.5 rounded-xl bg-gray-50 px-3 text-left active:bg-gray-100 ${compact ? 'py-2' : 'py-2.5'}`}>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">{n + 1}</span>
                <span className="min-w-0 flex-1 text-sm text-gray-800">{i.hint || i.label}</span>
                <span className="shrink-0 rounded-full bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-blue-700">+{i.gain}%</span>
                {!compact && <ChevronRight size={16} className="shrink-0 text-gray-300" />}
              </button>
            ))}
          </div>
        </div>
      )}

      <button onClick={() => { onToggle?.(!open); setOpen(!open) }} aria-expanded={open} className="mt-3 self-start text-xs font-medium text-blue-600 underline">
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
      {/* 옆 칸과 높이를 맞춰 늘어날 때 안내문은 맨 아래에 붙음 */}
      <p className="mt-auto pt-3 text-[11px] leading-relaxed text-gray-400">
        {compact ? t('원서에 넣을 것이 얼마나 갖춰졌는지 보여 주는 숫자예요. 합격 가능성과는 관계없어요.', 'Shows how much of your application is in place. It says nothing about your chances of admission.') : t('내 원서에 적어 둔 기록을 세어서 계산해요. 원서에 넣을 것이 얼마나 갖춰졌는지를 보여주는 숫자이고, 합격 가능성과는 관계없어요.', 'Counted from what you have recorded in your application. It shows how complete your materials are — it says nothing about admission chances.')}
      </p>
    </div>
  )
}
