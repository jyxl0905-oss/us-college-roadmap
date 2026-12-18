import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowRight, ClipboardCheck, Scale, MapIcon } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import { useReadiness } from '../app/ReadinessCard'
import { bestSat } from '../app/appData'
import { computeGpa } from '../app/gpa'
import { demoStore } from '../demo/demoData'
import { demoProfile, DEMO_USER_ID } from '../demo/demoProfile'
import SchoolLogo from '../browse/SchoolLogo'
import schoolsIndex from '../data/schools.index.json'
import { supabase } from '../lib/supabase'
import { loadSchools } from '../lib/schoolsCache'
import type { School } from '../lib/types'

const HeroMapPreview = lazy(() => import('./HeroMapPreview'))

// 첫 화면 오른쪽 미리보기 — 로그인하면 보게 될 대시보드를 줄인 모양.
// 숫자는 체험 모드(/demo) 예시 학생의 기록에서 실제와 같은 방식으로 계산 (따로 적어 둔 값 없음)
const names = new Map((schoolsIndex as unknown as { id: number; name: string }[]).map((s) => [s.id, s.name]))

// 학교 비교 미리보기에 쓰는 숫자 — 예시 학생의 목표 학교만, 필요한 칸만 DB에서 읽음 (실패하면 전체 목록에서 고름)
type Row = Pick<School, 'id' | 'name' | 'name_ko' | 'sat_mid50_low' | 'sat_mid50_high' | 'overall_accept_rate' | 'test_policy'>
function useTargetRows(ids: number[]): Row[] | null {
  const [rows, setRows] = useState<Row[] | null>(null)
  useEffect(() => {
    let off = false
    const done = (list: Row[]) => { if (!off) setRows(ids.map((id) => list.find((x) => x.id === id)).filter((x): x is Row => !!x)) }
    const fallback = () => loadSchools().then(done, () => done([]))
    if (!supabase) { void fallback(); return () => { off = true } }
    supabase.from('schools').select('id,name,name_ko,sat_mid50_low,sat_mid50_high,overall_accept_rate,test_policy').in('id', ids)
      .then(({ data, error }) => (error || !data || data.length === 0 ? fallback() : done(data as Row[])), fallback)
    return () => { off = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return rows
}

// 대시보드 미리보기 옆에 살짝 옅게 놓는 작은 카드 둘 — 이런 화면도 있다는 것만 보여 줌(마우스를 올리면 또렷해지고, 누르면 그 화면으로)
const SIDE = 'rounded-3xl border-2 border-gray-200 bg-white px-4 pb-3.5 pt-4 text-left opacity-60 transition-opacity duration-200 hover:opacity-100 focus-visible:opacity-100'
const Go = () => <span className="ml-auto inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-blue-600">{t('보기', 'Open')}<ArrowRight size={13} strokeWidth={2.2} /></span>

// 학교 비교: 막대 = 합격자 가운데 50%의 SAT 범위, 검은 선 = 예시 학생의 SAT, 오른쪽 숫자 = 전체 합격률. 숫자는 전부 DB의 공식 값
function ComparePreview({ ids, mySat }: { ids: number[]; mySat: number | null }) {
  const rows = useTargetRows(ids)
  const has = (r: Row) => r.test_policy !== 'test-free' && r.sat_mid50_low != null && r.sat_mid50_high != null
  // 범위를 공개했거나 시험을 안 보는 학교만, 범위가 높은 순서로 4곳
  const list = (rows ?? []).filter((r) => has(r) || r.test_policy === 'test-free').sort((a, b) => (has(b) ? b.sat_mid50_low! + b.sat_mid50_high! : 0) - (has(a) ? a.sat_mid50_low! + a.sat_mid50_high! : 0)).slice(0, 4)
  const lo = Math.max(800, Math.floor((Math.min(1600, ...list.filter(has).map((r) => r.sat_mid50_low!), mySat ?? 1600) - 40) / 50) * 50)
  const x = (v: number) => Math.max(0, Math.min(100, ((v - lo) / (1600 - lo)) * 100))
  const cols = 'grid grid-cols-[20px_1fr_2.75rem] items-center gap-2'
  if (rows !== null && list.length === 0) return null // 자료를 못 읽으면 이 칸은 내지 않음
  return (
    <button data-hero-compare onClick={() => navigate(`/compare?ids=${ids.join(',')}`)} aria-label={t('학교 비교 화면 보기', 'Open the school comparison')} className={`flex flex-col ${SIDE}`}>
      <span className="flex w-full items-center gap-1.5 text-sm font-bold text-gray-900"><Scale size={16} strokeWidth={2} className="shrink-0 text-blue-600" />{t('학교 비교', 'Compare schools')}<Go /></span>
      <span className={`${cols} mt-2.5 w-full text-[10.5px] text-gray-500`}><span /><span>{t('SAT 범위', 'SAT range')}</span><span className="text-right">{t('합격률', 'Admit')}</span></span>
      <span className="flex w-full flex-col">
        {rows === null ? ids.slice(0, 4).map((id) => <span key={id} className="my-1 h-5 animate-pulse rounded-lg bg-gray-100" />) : list.map((r) => (
          <span key={r.id} data-hero-compare-row className={`${cols} h-7`} title={t(r.name_ko ?? r.name, r.name)}>
            <SchoolLogo schoolId={r.id} name={r.name} size={20} />
            {has(r) ? (
              <span className="relative block h-4">
                <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-gray-100" />
                <span className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-blue-600" style={{ left: `${x(r.sat_mid50_low!)}%`, width: `${Math.max(2, x(r.sat_mid50_high!) - x(r.sat_mid50_low!))}%` }} />
                {mySat != null && <span className="absolute inset-y-0 w-0.5 rounded bg-gray-900" style={{ left: `calc(${x(mySat)}% - 1px)` }} />}
              </span>
            ) : <span className="truncate text-[11px] text-gray-400">{t('시험 점수 안 봄', 'Test-free')}</span>}
            <span className="text-right text-xs font-bold tabular-nums text-gray-900">{r.overall_accept_rate != null ? `${r.overall_accept_rate}%` : '—'}</span>
          </span>
        ))}
      </span>
      {mySat != null && <span className="mt-1.5 flex items-start gap-1.5 text-[10.5px] leading-snug text-gray-500"><span className="mt-px inline-block h-3 w-0.5 shrink-0 rounded bg-gray-900" />{t(`검은 선 = 예시 학생 SAT ${mySat} (자리만 표시, 합격 가능성 아님)`, `Black line = sample SAT ${mySat} (position only, not chances)`)}</span>}
    </button>
  )
}

// 대학 지도: 회색 점 = 사이트의 학교 전부, 파란 점 = 예시 학생의 목표 학교
function MapPreview({ ids }: { ids: number[] }) {
  return (
    <button data-hero-map-card onClick={() => navigate('/map')} aria-label={t('대학 지도 보기', 'Open the college map')} className={`flex flex-1 flex-col ${SIDE}`}>
      <span className="flex w-full items-center gap-1.5 text-sm font-bold text-gray-900"><MapIcon size={16} strokeWidth={2} className="shrink-0 text-blue-600" />{t('대학 지도', 'College map')}<Go /></span>
      <span className="my-auto block w-full pt-1.5"><Suspense fallback={<span className="block aspect-[975/610] w-full animate-pulse rounded-xl bg-gray-100" />}><HeroMapPreview ids={ids} label={t('미국 지도 위 대학 위치', 'Colleges on a U.S. map')} /></Suspense></span>
      <span className="flex items-center gap-1.5 text-[10.5px] leading-snug text-gray-500"><span className="inline-block h-2 w-2 shrink-0 rounded-full bg-blue-600" />{t(`목표 학교 · 회색 점은 ${names.size}곳 전체`, `Targets · gray dots: all ${names.size} schools`)}</span>
    </button>
  )
}

export default function HeroPreview() {
  const [profile] = useState(demoProfile)
  const r = useReadiness(DEMO_USER_ID, profile)
  const rec = demoStore()
  const gpa = computeGpa(rec.courses)
  const sat = bestSat(rec.tests)
  const toefl = rec.tests.find((x) => x.kind === 'toefl')
  const aps = rec.tests.filter((x) => x.kind === 'ap' && x.total !== null)
  if (!r) return null
  const C = 2 * Math.PI * 42
  const stats: [string, string][] = [
    ['GPA', gpa ? gpa.unweighted.toFixed(2) : '—'],
    ['SAT', String(sat?.total ?? '—')],
    ['TOEFL', String(toefl?.total ?? '—')],
    [t('AP 점수', 'AP scores'), aps.map((x) => x.total).join(' · ')],
  ]

  return (
    // 폰: 옆으로 밀어 보는 한 줄(비교 카드가 오른쪽에 살짝 걸쳐 보임) / 태블릿·작은 노트북: 자리가 좁아 대시보드 카드만 / 넓은 화면: 두 카드가 나란히
    <div data-hero-row className="-mr-5 flex snap-x items-stretch gap-3 overflow-x-auto pr-5 [scrollbar-width:none] md:mr-0 md:overflow-visible md:pr-0 [&::-webkit-scrollbar]:hidden">
    <div data-hero-preview className="w-[88%] shrink-0 snap-start rounded-3xl border-2 border-gray-200 bg-white md:w-full xl:w-auto xl:min-w-0 xl:flex-[1.7] xl:shrink">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-5 pt-5 md:px-6">
        <p className="font-bold text-gray-900">{t('로그인하면 보이는 화면', 'What you see after logging in')}</p>
        <p className="shrink-0 text-xs text-gray-500">{t('예시 학생 · 11학년', 'Sample student · grade 11')}</p>
      </div>

      {/* 원서 준비도 */}
      <div className="flex items-center gap-5 px-5 pt-5 md:px-6">
        <div className="relative h-28 w-28 shrink-0" role="img" aria-label={t(`원서 준비도 ${r.pct}%`, `Application readiness ${r.pct}%`)}>
          <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90">
            <circle cx="50" cy="50" r="42" fill="none" strokeWidth="9" className="stroke-gray-400/25" />
            <circle cx="50" cy="50" r="42" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-blue-600" strokeDasharray={C} strokeDashoffset={C * (1 - r.pct / 100)} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[26px] font-extrabold tabular-nums tracking-tight text-gray-900">{r.pct}%</span>
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-lg font-bold text-gray-900"><ClipboardCheck size={20} strokeWidth={2} className="shrink-0 text-blue-600" />{t('원서 준비도', 'Application readiness')}</p>
          <p className="mt-1 text-sm leading-relaxed text-gray-600">{t('성적·활동·에세이를 적을수록 올라가요. 합격 가능성이 아니라, 원서가 얼마나 채워졌는지예요.', 'Goes up as you log grades, activities and essays. It shows how complete your application is, not your chances.')}</p>
        </div>
      </div>

      {/* 먼저 할 일 */}
      <div className="px-5 pt-5 md:px-6">
        <p className="text-xs font-semibold text-gray-500">{t('지금 먼저 할 일', 'What to do first')}</p>
        <ol className="mt-1">
          {r.next.map((i, n) => (
            <li key={i.key} className={`flex items-center gap-3 py-2.5 text-sm text-gray-800 ${n > 0 ? 'border-t border-gray-100' : ''}`}>
              <span className="w-3 shrink-0 font-bold tabular-nums text-blue-600">{n + 1}</span>
              <span className="min-w-0 flex-1">{i.hint || i.label}</span>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-blue-700">+{i.gain}%</span>
            </li>
          ))}
        </ol>
      </div>

      {/* 지금 성적·시험 */}
      <dl className="mx-5 mt-2 grid grid-cols-4 border-y border-gray-100 py-3.5 md:mx-6">
        {stats.map(([k, v], i) => (
          <div key={k} className={i > 0 ? 'border-l border-gray-100 pl-3 md:pl-4' : ''}>
            <dt className="text-[11px] text-gray-500">{k}</dt>
            <dd className="text-lg font-extrabold tabular-nums tracking-tight text-gray-900 md:text-xl">{v}</dd>
          </div>
        ))}
      </dl>

      {/* 목표 학교 + 체험 */}
      <div className="flex items-center justify-between gap-3 px-5 py-4 md:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex shrink-0 gap-1">
            {profile.target_school_ids.slice(0, 5).map((id) => <SchoolLogo key={id} schoolId={id} name={names.get(id) ?? ''} size={24} />)}
          </span>
          <span className="truncate text-xs text-gray-600">{t(`목표 ${profile.target_school_ids.length}곳`, `${profile.target_school_ids.length} targets`)}</span>
        </div>
        <button onClick={() => navigate('/demo')} className="inline-flex shrink-0 items-center gap-1 py-1 text-sm font-semibold text-blue-600">{t('눌러 보기', 'Try it')}<ArrowRight size={15} strokeWidth={2.2} /></button>
      </div>
    </div>
    <div data-hero-side className="flex w-[70%] shrink-0 snap-start flex-col gap-3 md:max-xl:hidden xl:w-auto xl:min-w-0 xl:flex-1 xl:shrink">
      <p className="-mb-1 w-fit rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">{t('이런 화면도 있어요', 'Also inside')}</p>
      <ComparePreview ids={profile.target_school_ids.slice(0, 5)} mySat={sat?.total != null ? Number(sat.total) : null} />
      <MapPreview ids={profile.target_school_ids.slice(0, 5)} />
    </div>
    </div>
  )
}
