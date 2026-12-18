import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Pin } from 'lucide-react'
import { t } from '../i18n'
import { navigate, slugify } from '../lib/router'
import type { ProfileRow } from '../lib/profile'
import schoolsIndex from '../data/schools.index.json'
import SchoolLogo from '../browse/SchoolLogo'
import UsStudentBlock, { loadUsData, type UsSchool } from '../browse/UsStudentBlock'

// 시민권·영주권자 기준 비용 비교 — 미 교육부 College Scorecard의 '실제 부담액'(총비용에서 보조금·장학금을 뺀 평균)을
// 가정 소득 구간별로 줄 세워 보여 줌. 공립은 주 거주자 기준이라, 다른 주 학생에게는 타주 학비를 함께 표시.
interface IndexRow { id: number; name: string; name_ko: string | null; usnews_rank: number | null }
const nameOf = new Map((schoolsIndex as IndexRow[]).map((s) => [s.id, s]))
const BRACKETS = ['$0–30K', '$30–48K', '$48–75K', '$75–110K', '$110K+']
const usd = (n: number | null) => (n == null ? '—' : n <= 0 ? t('$0 이하', '$0 or less') : `$${n.toLocaleString('en-US')}`)

type Sort = 'asc' | 'desc' | 'rank'
type Kind = 'all' | 'private' | 'public'

export default function UsCostTab({ profile }: { profile: ProfileRow | null }) {
  const [data, setData] = useState<{ schools: UsSchool[]; url: string } | null>(null)
  const [bracket, setBracket] = useState(-1) // -1 = 전체 평균
  const [sort, setSort] = useState<Sort>('asc')
  const [kind, setKind] = useState<Kind>('all')
  const [mine, setMine] = useState(false)
  const [stateOnly, setStateOnly] = useState(false)
  const [open, setOpen] = useState<number | null>(null)
  const [limit, setLimit] = useState(40)
  useEffect(() => { void loadUsData().then((m) => setData({ schools: m.schools, url: m.scorecard_url })) }, [])

  const targetIds = profile?.target_school_ids
  const targets = useMemo(() => targetIds ?? [], [targetIds])
  const myState = profile?.us_state && profile.us_state !== 'outside' ? profile.us_state : null
  const valueOf = (s: UsSchool) => (bracket < 0 ? s.net_price : s.net_by_income[bracket] ?? null)

  const rows = useMemo(() => {
    if (!data) return []
    let r = data.schools.filter((s) => valueOf(s) != null && nameOf.has(s.id))
    if (kind !== 'all') r = r.filter((s) => (kind === 'public') === s.public)
    if (mine) r = r.filter((s) => targets.includes(s.id))
    if (stateOnly && myState) r = r.filter((s) => s.state === myState)
    const rank = (s: UsSchool) => nameOf.get(s.id)?.usnews_rank ?? 999
    return [...r].sort((a, b) => (sort === 'rank' ? rank(a) - rank(b) : sort === 'asc' ? valueOf(a)! - valueOf(b)! : valueOf(b)! - valueOf(a)!))
  }, [data, bracket, sort, kind, mine, stateOnly, myState, targets]) // eslint-disable-line react-hooks/exhaustive-deps
  const max = Math.max(1, ...rows.map((s) => valueOf(s) ?? 0))

  const chip = (on: boolean, label: string, onClick: () => void, key?: string) => (
    <button key={key ?? label} onClick={onClick} aria-pressed={on} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${on ? 'bg-gray-900 text-white' : 'border border-gray-200 bg-white text-gray-600'}`}>{label}</button>
  )

  return (
    <div data-us-cost>
      <div className="mt-4 rounded-xl border-2 border-blue-200 bg-blue-50/60 px-4 py-3.5">
        <p className="text-sm font-semibold text-gray-900">{t('시민권·영주권자가 1년에 실제로 내는 돈 (평균)', 'What U.S. students actually pay per year (average)')}</p>
        <p className="mt-1 text-xs leading-relaxed text-gray-700">
          {t('학비·기숙사·식비 등 총비용에서 보조금과 장학금을 뺀 금액(Net price)이에요. 미국 교육부가 연방 학자금을 받은 신입생을 기준으로 낸 평균이라, 우리 집 금액은 학교별 계산기(Net Price Calculator)로 다시 확인하세요. 주립대는 그 주에 사는 학생 기준이에요.', 'Net price: total cost (tuition, housing, food and more) minus grants and scholarships. It is the U.S. Department of Education’s average for first-year students receiving federal aid, so check each school’s Net Price Calculator for your own family. Public universities show in-state students.')}
        </p>
      </div>

      <p className="mt-4 text-sm font-semibold text-gray-900">{t('우리 집 연소득 구간', 'Family income')}</p>
      <div className="no-scrollbar -mx-5 mt-2 flex gap-1.5 overflow-x-auto px-5 pb-1">
        {chip(bracket < 0, t('전체 평균', 'All incomes'), () => setBracket(-1))}
        {BRACKETS.map((b, i) => chip(bracket === i, b, () => setBracket(i), b))}
      </div>

      <div className="no-scrollbar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1">
        {chip(sort === 'asc', t('낮은 순', 'Lowest'), () => setSort('asc'))}
        {chip(sort === 'desc', t('높은 순', 'Highest'), () => setSort('desc'))}
        {chip(sort === 'rank', t('순위 순', 'By rank'), () => setSort('rank'))}
        <span className="mx-1 w-px shrink-0 bg-gray-200" />
        {chip(kind === 'all', t('전체', 'All'), () => setKind('all'))}
        {chip(kind === 'private', t('사립', 'Private'), () => setKind('private'))}
        {chip(kind === 'public', t('주립', 'Public'), () => setKind('public'))}
        {(myState || targets.length > 0) && <span className="mx-1 w-px shrink-0 bg-gray-200" />}
        {myState && chip(stateOnly, t(`내 주(${myState})만`, `My state (${myState})`), () => setStateOnly((v) => !v))}
        {targets.length > 0 && chip(mine, t('내 목표 학교만', 'My targets'), () => setMine((v) => !v))}
      </div>
      {!myState && profile?.applicant_status === 'domestic' && (
        <button onClick={() => navigate('/settings')} className="mt-2 text-xs font-medium text-blue-600 underline">{t('설정에서 거주하는 주를 고르면 내 주 주립대를 따로 볼 수 있어요 →', 'Set your home state in Settings to filter your state’s public universities →')}</button>
      )}

      <p className="mt-2 text-xs text-gray-500">{!data ? t('불러오는 중…', 'Loading…') : t(`${rows.length}개 학교`, `${rows.length} schools`)}</p>
      <div className="mt-1.5 flex flex-col gap-2">
        {rows.slice(0, limit).map((s) => {
          const ix = nameOf.get(s.id)!
          const isOpen = open === s.id
          const outOfState = s.public && myState != null && s.state !== myState
          const tuition = s.public
            ? t(`주 거주자 학비 ${usd(s.tuition_in)} · 타주 ${usd(s.tuition_out)}`, `In-state tuition ${usd(s.tuition_in)} · out-of-state ${usd(s.tuition_out)}`)
            : t(`학비 ${usd(s.tuition_in)}`, `Tuition ${usd(s.tuition_in)}`)
          return (
            <div key={s.id} data-us-cost-row={s.id} className="rounded-xl border-2 border-gray-200 bg-white">
              <button onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-3.5 py-3 text-left">
                <SchoolLogo schoolId={s.id} name={ix.name} size={30} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-gray-900">{t(ix.name_ko ?? ix.name, ix.name)}</p>
                    <p className="shrink-0 text-sm font-bold tabular-nums text-gray-900">{usd(valueOf(s))}</p>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.max(2, Math.round(((valueOf(s) ?? 0) / max) * 100))}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-gray-400">{s.public ? t('주립', 'Public') : t('사립', 'Private')} · {s.state} · {tuition}</p>
                  {outOfState && <p className="mt-0.5 text-[11px] font-medium text-amber-700">{t('위 금액은 이 주에 사는 학생 기준이에요. 다른 주 학생은 타주 학비를 내서 더 많이 들어요.', 'The figure above is for in-state students. Out-of-state students pay nonresident tuition, so it costs more.')}</p>}
                </div>
                <ChevronDown size={16} className={`shrink-0 text-gray-400 ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="border-t border-gray-100 px-2 py-2">
                  <UsStudentBlock schoolId={s.id} profile={profile} viewDomestic />
                  <button onClick={() => navigate(`/schools/${slugify(ix.name)}`)} className="mx-2 mt-2 text-xs text-blue-600 underline">{t('학교 상세 →', 'School details →')}</button>
                </div>
              )}
            </div>
          )
        })}
        {data && rows.length === 0 && <p className="rounded-xl bg-white px-4 py-6 text-center text-sm text-gray-500 ring-1 ring-gray-200">{t('조건에 맞는 학교가 없어요.', 'No schools match.')}</p>}
      </div>
      {rows.length > limit && (
        <button onClick={() => setLimit((n) => n + 40)} className="mt-3 w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 active:bg-gray-50">{t(`${rows.length - limit}곳 더 보기`, `Show ${rows.length - limit} more`)}</button>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-gray-400">
        <Pin size={12} strokeWidth={2} className="mr-1 inline -mt-0.5" />
        {t('평균값이에요 — 같은 소득이어도 자산·가족 수에 따라 달라지고, 금액은 해마다 바뀌어요. 숫자가 없는 학교는 목록에서 빠져 있어요. 출처: ', 'These are averages — your amount depends on assets and family size, and figures change every year. Schools with no figure are left out. Source: ')}
        {data && <a href={data.url} target="_blank" rel="noreferrer" className="underline">{t('미국 교육부 College Scorecard (2026년 6월 발표)', 'U.S. Dept. of Education College Scorecard (June 2026 release)')}</a>}
      </p>
    </div>
  )
}
