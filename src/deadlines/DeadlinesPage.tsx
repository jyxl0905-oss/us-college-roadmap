import { PageSkeleton } from '../ui/Skeleton'
import { tierSchoolsQuery } from '../lib/tierSchools'
import { timingLabel } from '../lib/academics'
import { useEffect, useState } from 'react'
import type { School } from '../lib/types'
import { supabase } from '../lib/supabase'
import { navigate, goBack } from '../lib/router'
import type { ProfileRow } from '../lib/profile'
import SchoolLogo from '../browse/SchoolLogo'
import { t, localizeRows, getLang } from '../i18n'
import { CalendarDays, AlertTriangle, ChevronDown, ExternalLink } from 'lucide-react'
import { demoStore, isDemoUser } from '../demo/demoData'
import MonthCalendar from './MonthCalendar'
import { bandsOf, cycleEndYear, timingRange, todayIso, type CalItem, type PlanType } from './deadlineItems'

// 시기 라벨("11월 초") → 정렬 키. 입시 사이클 기준 8월이 가장 이름
export function timingSortKey(label: string | null): number {
  if (!label) return 999
  const m = label.match(/(\d+)월\s*(초|중순|말)?/)
  if (!m) return 999
  const month = Number(m[1])
  const cycleMonth = month >= 8 ? month - 8 : month + 5 // 8월=0 … 7월=11
  const part = m[2] === '초' ? 0 : m[2] === '중순' ? 1 : m[2] === '말' ? 2 : 1
  return cycleMonth * 10 + part
}

export interface DeadlineEntry {
  school: School
  plan: PlanType
  timing: string | null
}

// 학교 1곳 → 제공 전형별 마감 항목들
export function entriesForSchool(s: School): DeadlineEntry[] {
  const out: DeadlineEntry[] = []
  if (s.ed_offered) out.push({ school: s, plan: 'ED', timing: s.ed_timing ?? null })
  if (s.rea_offered) out.push({ school: s, plan: 'REA', timing: s.ea_timing ?? null })
  if (s.ea_offered) out.push({ school: s, plan: 'EA', timing: s.ea_timing ?? null })
  if (s.ed2_offered) out.push({ school: s, plan: 'ED II', timing: s.ed2_timing ?? null })
  if (s.rd_timing) out.push({ school: s, plan: 'RD', timing: s.rd_timing })
  return out
}

export function sortEntries(entries: DeadlineEntry[]): DeadlineEntry[] {
  return [...entries].sort((a, b) => timingSortKey(a.timing) - timingSortKey(b.timing))
}

const planBadge: Record<PlanType, string> = {
  ED: 'bg-red-50 text-red-700',
  'ED II': 'bg-red-50 text-red-700',
  REA: 'bg-amber-50 text-amber-800',
  EA: 'bg-blue-50 text-blue-700',
  RD: 'bg-gray-100 text-gray-600',
}

// 용어집 term → 전형 타입 매칭용 접두사
const glossaryPrefix: Record<PlanType, string> = {
  ED: 'ED (',
  EA: 'EA (',
  REA: 'REA',
  'ED II': 'ED II',
  RD: 'RD',
}

interface DeadlinesPageProps {
  userId: string
  profile: ProfileRow
}

// F4 연동: 보드에서 배정한 라운드 → 캘린더에 그 라운드 마감만 표시
const roundToPlan: Record<string, PlanType> = { ed: 'ED', ed2: 'ED II', ea: 'EA', rea: 'REA', rd: 'RD' }
interface AppRow { school_id: number; round: string | null; student_deadline?: string | null }

// 정확한 날짜는 사이트에 적지 않음(해마다 바뀜) — 학교 공식 마감 페이지로 바로 가는 칸
const OFFICIAL_SHOW = 6
function OfficialDates({ schools }: { schools: School[] }) {
  const [all, setAll] = useState(false)
  const shown = all || schools.length <= OFFICIAL_SHOW + 1 ? schools : schools.slice(0, OFFICIAL_SHOW)
  return (
    <section data-official-dates className="mt-3 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3.5">
      <h2 className="flex items-start gap-2 text-[15px] font-bold leading-snug text-amber-900"><AlertTriangle size={18} strokeWidth={2.2} className="mt-px shrink-0" /><span className="text-balance break-keep">{t('정확한 마감일은 학교 공식 사이트에서 확인하세요', 'Check the exact date on each school’s official site')}</span></h2>
      <p className="mt-1 text-[13px] leading-relaxed text-amber-900">{t('마감일은 해마다 바뀔 수 있어서 여기엔 대략의 시기만 보여 드려요.', 'Dates can change every year, so this calendar shows approximate windows only.')}</p>
      {shown.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {shown.map((s) => (
            <a key={s.id} data-official-link={s.id} href={s.deadlines_source_url!} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-amber-300 bg-white py-1.5 pl-2 pr-3 text-[13px] font-semibold text-gray-900 active:bg-gray-50">
              <SchoolLogo schoolId={s.id} name={s.name} size={20} /><span className="truncate">{getLang() === 'ko' && s.name_ko ? s.name_ko : s.name}</span><ExternalLink size={13} strokeWidth={2.2} className="shrink-0 text-gray-500" />
            </a>
          ))}
          {shown.length < schools.length && <button onClick={() => setAll(true)} className="rounded-full px-2.5 py-1.5 text-[13px] font-semibold text-amber-900 underline">{t(`${schools.length - shown.length}곳 더 보기`, `${schools.length - shown.length} more`)}</button>}
        </div>
      )}
      <button onClick={() => navigate('/app/colleges')} className="mt-2.5 text-left text-[13px] font-semibold text-amber-900 underline">{t('확인한 날짜를 내 원서에 적어 두면 달력에 그날로 표시돼요 →', 'Enter the date you found in My App and it shows on that day →')}</button>
    </section>
  )
}

// F3: 마감 캘린더 — 내 목표 학교의 지원 마감을 한 달 달력 위에 표시 (로그인 전용)
export default function DeadlinesPage({ userId, profile }: DeadlinesPageProps) {
  const [schools, setSchools] = useState<School[] | null>(null)
  const [glossary, setGlossary] = useState<{ term: string; definition_ko: string }[]>([])
  const [rounds, setRounds] = useState<AppRow[]>([])
  const [view, setView] = useState<{ y: number; m: number } | null>(null) // 보고 있는 달 (null = 다음 마감이 있는 달)
  const [band, setBand] = useState<string | null>(null) // 달력에서 누른 띠
  const [openRow, setOpenRow] = useState<string | null>(null) // 자세히 펼친 줄
  const [showAll, setShowAll] = useState(false) // 이 달 목록을 끝까지 펼침

  const hasTarget =
    (profile.target_mode === 'schools' && profile.target_school_ids.length > 0) ||
    (profile.target_mode === 'tier' && profile.target_tier !== null)

  useEffect(() => {
    if (!supabase || !hasTarget) {
      setSchools([])
      return
    }
    const query =
      profile.target_mode === 'schools'
        ? supabase.from('schools').select('*').in('id', profile.target_school_ids)
        : tierSchoolsQuery(profile.target_tier)
    Promise.all([
      query,
      supabase.from('glossary').select('term, definition_ko, term_en, definition_en'),
      isDemoUser(userId) ? Promise.resolve({ data: demoStore().applications as AppRow[] }) : supabase.from('applications').select('school_id, round, student_deadline').eq('user_id', userId),
    ]).then(([sc, gl, ap]) => {
      setSchools(localizeRows((sc.data ?? []) as School[]))
      setGlossary(localizeRows(gl.data ?? []))
      setRounds((ap.data ?? []) as AppRow[])
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, profile.target_mode, profile.target_tier, profile.target_school_ids.join(',')])

  const definitionFor = (plan: PlanType) =>
    glossary.find((g) => g.term.startsWith(glossaryPrefix[plan]))?.definition_ko ?? null

  if (!hasTarget)
    return (
      <div className="min-h-dvh bg-gray-50">
        <div className="mx-auto max-w-md px-5 py-16 text-center">
          <p className="flex justify-center text-blue-600"><CalendarDays size={40} strokeWidth={1.9} /></p>
          <h1 className="mt-4 text-xl font-bold text-gray-900">{t('마감 캘린더', 'Deadline Calendar')}</h1>
          <p className="mt-3 text-sm text-gray-500">{t('목표 학교를 설정하면 캘린더가 생성됩니다.', 'Set your target schools to build your calendar.')}</p>
          <button
            onClick={() => navigate('/schools')}
            className="mt-6 w-full rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white active:bg-blue-700"
          >
            {t('대학 둘러보기에서 목표 정하기', 'Pick targets in Browse Colleges')}
          </button>
          <button onClick={() => navigate('/')} className="mt-4 text-sm text-gray-400 underline">
            {t('홈으로 돌아가기', 'Back to home')}
          </button>
        </div>
      </div>
    )

  if (schools === null) return <PageSkeleton />

  // 달력 항목: 직접 적은 마감일이 있으면 그 날짜로, 없으면 공식 시기(초·중순·말) 기간으로
  const endYear = cycleEndYear(profile.grad_year)
  const items: CalItem[] = []
  const undated: DeadlineEntry[] = [] // 롤링·시기 미공개 — 달력에 그릴 날짜가 없음
  const noData: School[] = []
  for (const s of schools) {
    const app = rounds.find((r) => r.school_id === s.id)
    const assigned = app?.round ? roundToPlan[app.round] ?? null : null
    const entries = entriesForSchool(s)
    if (app?.student_deadline) {
      const day = app.student_deadline.slice(0, 10)
      const timing = entries.find((e) => e.plan === assigned)?.timing ?? null
      items.push({ id: `${s.id}-mine`, school: s, plan: assigned, timing, start: day, end: day, exact: true, priority: false })
      if (assigned) continue
    }
    if (entries.length === 0) { if (!app?.student_deadline) noData.push(s); continue }
    for (const e of entries) {
      if (assigned && e.plan !== assigned) continue // 라운드를 정한 학교는 그 라운드 마감만
      const range = e.timing ? timingRange(e.timing, e.plan, endYear) : null
      if (range) items.push({ id: `${s.id}-${e.plan}`, school: s, plan: e.plan, timing: e.timing, ...range, exact: false, priority: e.timing!.startsWith('롤링') })
      else undated.push(e)
    }
  }
  items.sort((a, b) => a.start.localeCompare(b.start) || Number(b.exact) - Number(a.exact) || a.school.name.localeCompare(b.school.name))

  // 달 이동 범위: 내가 지원하는 입시(8월~다음 해 8월)와 오늘, 적어 둔 날짜를 모두 포함
  const idx = (d: string) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7)) - 1
  const today = todayIso()
  const next = items.find((i) => i.end >= today) ?? items[items.length - 1]
  const all = [idx(today), (endYear - 1) * 12 + 7, endYear * 12 + 7, ...items.map((i) => idx(i.start))]
  const min = Math.min(...all), max = Math.max(...all)
  const cur = view ? view.y * 12 + view.m - 1 : idx(next ? next.start : today)
  const go = (n: number) => { setView({ y: Math.floor(n / 12), m: (n % 12) + 1 }); setBand(null); setOpenRow(null); setShowAll(false) }
  const year = Math.floor(cur / 12), month = (cur % 12) + 1
  const monthName = (n: number, long = false) => { const m = (n % 12) + 1; return t(`${m}월`, new Date(2000, m - 1, 1).toLocaleDateString('en-US', { month: long ? 'long' : 'short' })) }
  const months = [...new Set(items.map((i) => idx(i.start)))].sort((a, b) => a - b)
  const inMonth = items.filter((i) => idx(i.start) === cur)
  const picked = band ? bandsOf(inMonth).find((b) => b.key === band) : undefined
  const list = picked ? picked.items : inMonth
  // 공식 페이지 링크: 보고 있는 달(또는 누른 띠)의 학교, 이 달에 마감이 없으면 목표 학교 전체
  const officialSchools = [...new Map((list.length > 0 ? list.map((i) => i.school) : schools).filter((s) => s.deadlines_source_url).map((s) => [s.id, s])).values()]
  const short = !picked && !showAll && list.length > 5 ? list.slice(0, 4) : list // 스크롤을 줄이려고 4줄만 먼저
  const when = (i: CalItem) => (i.exact ? t(`${Number(i.start.slice(5, 7))}월 ${Number(i.start.slice(8))}일`, new Date(`${i.start}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })) : i.priority ? t(i.timing!.match(/\d{1,2}월\s*(초|중순|말)?/)![0], timingLabel(i.timing!.match(/\d{1,2}월\s*(초|중순|말)?/)![0]) ?? '') : timingLabel(i.timing))

  const row = (i: CalItem) => {
    const s = i.school
    const isOpen = openRow === i.id
    const def = i.plan ? definitionFor(i.plan) : null
    const early = i.plan === 'ED' || i.plan === 'ED II' || i.plan === 'EA' || i.plan === 'REA'
    const edRate = (i.plan === 'ED' || i.plan === 'ED II') && s.ed_applied != null && s.ed_admitted != null && s.ed_applied > 0 ? Math.round((s.ed_admitted / s.ed_applied) * 1000) / 10 : null
    return (
      <div key={i.id} data-deadline-row={i.id}>
        <button onClick={() => setOpenRow(isOpen ? null : i.id)} aria-expanded={isOpen} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left active:bg-gray-50">
          <SchoolLogo schoolId={s.id} name={s.name} size={26} />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-900">{getLang() === 'ko' && s.name_ko ? s.name_ko : s.name}</span>
          {i.plan && <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${planBadge[i.plan]}`}>{i.plan}</span>}
          <span className={`shrink-0 text-xs font-semibold tabular-nums ${i.end < today ? 'text-gray-400' : 'text-gray-900'}`}>{when(i)}</span>
          <ChevronDown size={15} strokeWidth={2} className={`shrink-0 text-gray-300 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
        {isOpen && (
          <div className="px-3 pb-3 text-xs leading-relaxed text-gray-600">
            {i.exact && <p>{t('내가 적어 둔 마감일이에요.', 'The deadline you entered.')}{i.timing ? t(` 학교 공식 시기: ${timingLabel(i.timing)}`, ` School’s published window: ${timingLabel(i.timing)}`) : ''}</p>}
            {i.priority && <p>{timingLabel(i.timing)}</p>}
            <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px]">
              {s.overall_accept_rate != null && <span className="rounded-full bg-gray-100 px-2 py-0.5">{t(`합격률 ${s.overall_accept_rate}%`, `Accept ${s.overall_accept_rate}%`)}</span>}
              {profile.applicant_status !== 'domestic' && s.intl_accept_rate !== null && <span className="rounded-full bg-gray-100 px-2 py-0.5">{t(`국제 ${s.intl_accept_rate}%`, `Intl. ${s.intl_accept_rate}%`)}</span>}
              {edRate !== null ? <span className="rounded-full bg-red-50 px-2 py-0.5 text-red-700">{t(`ED 합격률 ${edRate}% (CDS ${s.ed_cds_year ?? ''})`, `ED accept ${edRate}% (CDS ${s.ed_cds_year ?? ''})`)}</span>
                : early && (s.overall_accept_rate != null || s.intl_accept_rate !== null) ? <span className="text-gray-400">{t('전체 지원자 기준이에요. 이 방식만의 합격률은 공개되지 않았어요.', 'All applicants; this round’s rate isn’t published.')}</span> : null}
            </div>
            {def && <p className="mt-1.5"><strong className="text-gray-700">{i.plan}</strong> · {def}</p>}
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
              {s.deadlines_source_url && <a href={s.deadlines_source_url} target="_blank" rel="noreferrer" className="text-blue-600 underline">{t('공식 페이지 확인 ↗', 'Check official page ↗')}</a>}
              <button onClick={() => navigate('/app/colleges')} className="text-blue-600 underline">{i.exact ? t('날짜 고치기', 'Edit date') : t('정확한 날짜 적어 두기', 'Enter the exact date')}</button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-gray-50">
      <div className="mx-auto max-w-md px-5 py-6 pb-16 lg:max-w-4xl">
        <div className="flex items-center gap-3">
          <button onClick={() => goBack('/')} aria-label={t('뒤로', 'Back')} className="rounded-lg p-2 text-gray-500 active:bg-gray-100">
            ←
          </button>
          <h1 className="text-xl font-bold text-gray-900">{t('마감 캘린더', 'Deadline Calendar')}</h1>
        </div>

        {/* 마감이 있는 달로 바로 가기 */}
        {months.length > 0 && (
          <div data-month-chips className="mt-3 flex flex-wrap gap-1.5">
            {months.map((n) => (
              <button key={n} onClick={() => go(n)} aria-pressed={n === cur} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${n === cur ? 'bg-blue-600 text-white' : 'border border-gray-200 bg-white text-gray-700'}`}>
                {monthName(n)} <span className="font-medium opacity-70">{items.filter((i) => idx(i.start) === n).length}</span>
              </button>
            ))}
          </div>
        )}

        <div className="mt-3 lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start lg:gap-4">
          <div>
            <MonthCalendar
              year={year} month={month} items={inMonth} selected={picked ? band : null} onSelect={(k) => { setBand(k); setOpenRow(null) }}
              onMove={(d) => go(cur + d)} canPrev={cur > min} canNext={cur < max}
              title={t(`${year}년 ${month}월`, `${monthName(cur, true)} ${year}`)}
            />
            <OfficialDates schools={officialSchools} />
            <p className="mt-2 text-xs leading-relaxed text-gray-500">{t('색 띠는 마감이 있는 대략의 기간이에요(초·중순·말).', 'Colored bands show roughly when a deadline falls (early, mid or late month).')}</p>
          </div>

          <div className="mt-4 lg:mt-0">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900">
                {picked ? `${when(picked.items[0])} · ${picked.priority ? t('우선 마감', 'Priority') : picked.plan ?? t('내 마감일', 'My deadline')}` : t(`${month}월 마감`, `${monthName(cur, true)} deadlines`)}
                <span className="ml-1.5 text-xs font-normal text-gray-400">{t(`${list.length}건`, `${list.length}`)}</span>
              </h2>
              {picked && <button onClick={() => setBand(null)} className="text-xs font-medium text-blue-600 underline">{t('이 달 전체 보기', 'Show whole month')}</button>}
            </div>
            {list.length > 0 ? (
              <div className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-2xl border-2 border-gray-200 bg-white">
                {short.map(row)}
                {short.length < list.length && <button data-show-all onClick={() => setShowAll(true)} className="w-full px-3 py-2.5 text-center text-[13px] font-semibold text-blue-600 active:bg-gray-50">{t(`나머지 ${list.length - short.length}건 보기`, `Show ${list.length - short.length} more`)}</button>}
              </div>
            ) : (
              <p className="mt-2 rounded-2xl border-2 border-dashed border-gray-200 px-4 py-5 text-center text-xs text-gray-400">
                {items.length === 0 ? t('목표 학교의 마감 시기가 아직 없어요. 학교 공식 페이지를 확인해 주세요.', 'No deadline windows for your target schools yet. Please check each school’s official page.') : t('이 달에는 마감이 없어요.', 'No deadlines this month.')}
              </p>
            )}

            {undated.length > 0 && (
              <details data-undated className="mt-3 rounded-2xl border-2 border-gray-200 bg-white px-3 py-2.5">
                <summary className="cursor-pointer text-xs font-semibold text-gray-700">{t(`달력에 없는 마감 ${undated.length}건 (마감일 없음·시기 미공개)`, `${undated.length} not on the calendar (rolling or not published)`)}</summary>
                <div className="mt-2 flex flex-col gap-1.5">
                  {undated.map((e) => (
                    <p key={`${e.school.id}-${e.plan}`} className="flex items-center gap-2 text-xs text-gray-600">
                      <SchoolLogo schoolId={e.school.id} name={e.school.name} size={20} />
                      <span className="min-w-0 flex-1 truncate">{getLang() === 'ko' && e.school.name_ko ? e.school.name_ko : e.school.name} · {e.plan}</span>
                      <span className="shrink-0">{timingLabel(e.timing) ?? t('시기 미공개', 'Not published')}</span>
                      {e.school.deadlines_source_url && <a href={e.school.deadlines_source_url} target="_blank" rel="noreferrer" className="shrink-0 text-blue-600 underline">{t('공식 ↗', 'Official ↗')}</a>}
                    </p>
                  ))}
                </div>
              </details>
            )}
            {noData.length > 0 && (
              <p className="mt-3 text-xs leading-relaxed text-gray-400">
                {t('마감 정보를 확인하지 못한 학교: ', 'No deadline info: ')}{noData.map((s) => (getLang() === 'ko' && s.name_ko ? s.name_ko : s.name)).join(', ')}
              </p>
            )}
            <button onClick={() => navigate('/guide/apply')} className="mt-3 text-left text-[13px] font-semibold text-blue-600 underline">
              {t('ED·EA·REA 차이 보기 →', 'How ED, EA and REA differ →')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
