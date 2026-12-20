import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { BarChart3, ScatterChart, Wallet, GraduationCap, Trophy, PencilLine, MapPin, Banknote, ChevronDown } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import type { School } from '../lib/types'
import type { ProfileRow } from '../lib/profile'
import { loadSchools } from '../lib/schoolsCache'
import { useMine } from '../lib/useMine'
import { costFor } from './CostBlock'
import { useUsSchools } from './UsStudentBlock'
import SchoolLogo from './SchoolLogo'
import { majorLabel, majorParent, directAdmitParent } from '../data/majors'
import { regionLabels, schoolRegion } from './region'
import { US_STATES } from '../data/usStates'
import rankingsData from '../data/major-rankings.json'

// 학교 비교를 그래프로 — 모두 공식 숫자(CDS·학교 공식 비용·미 교육부 College Scorecard·US News 전공 순위)만 그리고,
// 내 SAT·UW GPA(내 원서에 적어 둔 값)는 선으로 겹쳐 보여 줌. 합격 가능성은 계산하지도 말하지도 않음.
interface RankList { url: string; edition: string | null; items: { rank: number; school_id: number | null }[] }
const RANKINGS = rankingsData as unknown as Record<string, RankList>
const CompareMap = lazy(() => import('./CompareMap'))
// 색은 일을 하나씩만 — 학교 구분은 로고·이름·번호가 하고, 숫자는 파랑 한 가지(진함/옅음)로만 그림. 내 숫자는 검은 선.
const INK = 'var(--color-blue-600, #2563eb)'
const INK_SOFT = 'var(--color-blue-200, #bfdbfe)'
const NEUTRAL = '#94a3b8'
const PIN = '#334155'
// 순위 목록에만 있는 세부 전공 이름
const mLabel = (k: string) => (k === 'engineering_mechanical' ? t('기계공학 (Mechanical Engineering)', 'Mechanical Engineering') : k === 'engineering_electrical' ? t('전기·전자공학 (Electrical Engineering)', 'Electrical Engineering') : majorLabel(k))
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const kUsd = (n: number) => `$${Math.round(n / 1000)}K`
const short = (s: School) => t(s.name_ko ?? s.name, s.name).replace(/\s*\(.*?\)\s*/g, '').replace(/^University of California, /, 'UC ')

// 폰: 제목을 누르면 접고 펼침. 성적·합격률 그래프는 펼친 채로, 비용·졸업 후·전공·지도는 접힌 채로 시작 (넓은 화면은 늘 전부 보임)
const FOLDED_FIRST = new Set(['tuition', 'cost', 'outcomes', 'major', 'location'])
function Box({ icon: Icon, title, hint, children, id }: { icon: typeof BarChart3; title: string; hint?: string; children: React.ReactNode; id: string }) {
  const [open, setOpen] = useState(!FOLDED_FIRST.has(id))
  return (
    <section data-chart={id} className="rounded-2xl border-2 border-gray-200 bg-white px-4 py-4">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-2 text-left md:pointer-events-none">
        <h2 className="flex min-w-0 flex-1 items-center gap-1.5 text-[15px] font-bold text-gray-900"><Icon size={17} strokeWidth={2} className="shrink-0 text-blue-600" />{title}</h2>
        <ChevronDown size={18} strokeWidth={2.2} className={`shrink-0 text-gray-400 md:hidden ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className={`phone-detail ${open ? 'is-open' : ''}`}>
        {hint && <p className="mt-0.5 text-xs leading-relaxed text-gray-500">{hint}</p>}
        <div className="mt-3">{children}</div>
      </div>
    </section>
  )
}
// 학교 로고 (못 불러오면 번호나 첫 글자). num = 지도·산점도·순위표에서 학교를 찾는 번호
const Mark = ({ s, i, size = 26, num = false }: { s: School; i: number; size?: number; num?: boolean }) => (
  <span className="relative inline-flex shrink-0 items-center justify-center rounded-md bg-gray-100 text-[11px] font-bold text-gray-500" style={{ width: size, height: size }}>
    {num ? i + 1 : short(s).slice(0, 1)}
    <span className="absolute inset-0"><SchoolLogo schoolId={s.id} name={s.name} size={size} /></span>
    {num && <span className="absolute -bottom-1 -right-1 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full text-[9px] font-bold leading-none text-white ring-2 ring-white" style={{ background: PIN }}>{i + 1}</span>}
  </span>
)
const Name = ({ s, i, num = false }: { s: School; i: number; num?: boolean }) => <span className="flex min-w-0 items-center gap-2"><Mark s={s} i={i} num={num} /><span className="line-clamp-2 break-keep text-[12.5px] font-medium leading-tight text-gray-800">{short(s)}</span></span>
const Source = ({ children }: { children: React.ReactNode }) => <p className="mt-2.5 text-[11px] leading-relaxed text-gray-400">{children}</p>

// 마우스를 올린 학교를 모든 그래프에서 함께 강조 (나머지는 옅게). 터치 화면에서는 켜지지 않음
type RowAttrs = { className: string; onPointerEnter: (e: React.PointerEvent) => void; onPointerLeave: () => void; 'data-hot'?: '1' }
// 가로 막대 한 줄 (값이 없으면 '미공개')
function BarRow({ s, i, value, max, label, color, row }: { s: School; i: number; value: number | null; max: number; label: string; color?: string; row: (id: number, base: string) => RowAttrs }) {
  return (
    <div {...row(s.id, 'grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-2')}>
      <Name s={s} i={i} />
      <div className="h-3 overflow-hidden rounded-full bg-gray-100">{value != null && <div className="h-full rounded-full" style={{ width: `${Math.max(2, (value / max) * 100)}%`, background: color ?? INK }} />}</div>
      <span className={`w-16 text-right text-[12px] tabular-nums ${value != null ? 'font-semibold text-gray-900' : 'text-gray-400'}`}>{value != null ? label : t('미공개', 'n/a')}</span>
    </div>
  )
}

export default function CompareCharts({ schools, profile, userId, viewAs }: { schools: School[]; profile: ProfileRow | null; userId: string | null; viewAs: 'intl' | 'domestic' }) {
  const mine = useMine(userId, profile)
  const us = useUsSchools(true)
  const [all, setAll] = useState<School[]>([])
  useEffect(() => { let off = false; loadSchools().then((l) => { if (!off) setAll(l) }, () => {}); return () => { off = true } }, [])
  const intl = viewAs === 'intl'
  const myState = profile?.us_state && profile.us_state !== 'outside' ? profile.us_state : null

  // 전공 — 내 희망 전공(또는 그 상위 계열)의 순위 목록이 있으면 그걸 먼저
  const majorKeys = Object.keys(RANKINGS)
  const [showAllMajors, setShowAllMajors] = useState(false)
  // 설정에서 고른 희망 전공(1·2순위) — 각 전공의 순위 목록(없으면 상위 계열 목록)과 '정해서 지원' 판정에 씀
  const myMajors = [...new Set([profile?.major_primary, profile?.major_secondary].filter((m): m is string => !!m && m !== 'undecided'))]
    .map((m) => ({ m, key: [m, majorParent(m)].find((k): k is string => !!k && !!RANKINGS[k]) ?? null, da: directAdmitParent(m) }))
  const myKeys = myMajors.map((x) => x.key).filter((k): k is string => !!k)
  const [hot, setHot] = useState<number | null>(null)
  const hotOn = (id: number) => ({ onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') setHot(id) }, onPointerLeave: () => setHot(null) })
  const dim = (id: number) => (hot == null ? '' : hot === id ? '' : 'opacity-45')
  const row = (id: number, base: string): RowAttrs => ({ ...hotOn(id), ...(hot === id ? { 'data-hot': '1' as const } : {}), className: `${base} -mx-1.5 rounded-lg px-1.5 py-1 transition-[opacity,background-color,box-shadow] duration-150 ${hot == null ? '' : hot === id ? 'bg-blue-50 ring-1 ring-blue-200' : 'opacity-45'}` })

  const rateOf = (s: School) => (intl ? s.intl_accept_rate ?? s.overall_accept_rate ?? null : s.overall_accept_rate ?? null)
  const hasSat = (s: School) => s.test_policy !== 'test-free' && s.sat_mid50_low != null && s.sat_mid50_high != null

  // ── SAT 범위 축
  const satSchools = schools.filter(hasSat)
  const satMin = Math.max(800, Math.floor((Math.min(...satSchools.map((s) => s.sat_mid50_low!), mine.sat ?? 1600) - 40) / 50) * 50)
  const sx = (v: number) => Math.max(0, Math.min(100, ((v - satMin) / (1600 - satMin)) * 100))
  // ── GPA 축 (4.0 만점으로 발표한 학교만)
  const gpaOf = (s: School) => (s.avg_gpa != null && s.avg_gpa_scale === '4.0 scale' ? s.avg_gpa : null)
  const gpaSchools = schools.filter((s) => gpaOf(s) != null)
  const gpaMin = Math.min(3, Math.floor((Math.min(...gpaSchools.map((s) => gpaOf(s)!), mine.gpa ?? 4) - 0.1) * 10) / 10)
  const gx = (v: number) => Math.max(0, Math.min(100, ((v - gpaMin) / (4 - gpaMin)) * 100))

  // ── 산점도: 가로 SAT 중간값, 세로 합격률(낮은 쪽이 잘 보이게 제곱근 눈금)
  const W = 340, H = 244, L = 34, R = 10, T = 26, B = 30
  const px = (sat: number) => L + ((Math.max(1000, Math.min(1600, sat)) - 1000) / 600) * (W - L - R)
  const py = (rate: number) => T + (1 - Math.sqrt(Math.max(0, Math.min(100, rate)) / 100)) * (H - T - B)
  const mid = (s: School) => (s.sat_mid50_low! + s.sat_mid50_high!) / 2
  const cloud = useMemo(() => all.filter((s) => s.kind !== 'art' && hasSat(s) && rateOf(s) != null && !schools.some((x) => x.id === s.id)), [all, schools, intl]) // eslint-disable-line react-hooks/exhaustive-deps
  const points = schools.map((s, i) => ({ s, i })).filter(({ s }) => hasSat(s) && rateOf(s) != null)

  // ── 비용
  const costs = schools.map((s) => costFor(s.id))
  const maxCost = Math.max(1, ...costs.map((c) => c?.total ?? 0))
  const usOf = (s: School) => us?.get(s.id) ?? null
  const maxUs = Math.max(1, ...schools.map((s) => usOf(s)?.coa ?? 0))
  const maxTuition = Math.max(1, ...schools.map((s, i) => (intl ? (costs[i]?.tuition != null ? costs[i]!.tuition! + (costs[i]!.fees ?? 0) : usOf(s)?.tuition_out ?? 0) : Math.max(usOf(s)?.tuition_in ?? 0, usOf(s)?.public ? usOf(s)!.tuition_out ?? 0 : 0))))
  const maxEarn = Math.max(1, ...schools.map((s) => usOf(s)?.earnings_10yr ?? 0))
  const maxDebt = Math.max(1, ...schools.map((s) => usOf(s)?.median_debt ?? 0))

  // 값이 큰 순서로 줄 세우기 (값이 없는 학교는 맨 아래)
  const order = (val: (s: School, i: number) => number | null) => schools.map((s, i) => ({ s, i, v: val(s, i) })).sort((a, b) => (a.v == null ? (b.v == null ? 0 : 1) : b.v == null ? -1 : b.v - a.v))
  const tuitionOne = (s: School, i: number) => (intl ? (costs[i]?.tuition != null ? costs[i]!.tuition! + (costs[i]!.fees ?? 0) : usOf(s)?.tuition_out ?? null) : null)
  // 내가 낼 학비 — 주립대는 사는 주면 주 거주자 학비, 아니면(또는 주를 모르면) 타주 학비
  const myTuition = (s: School, i: number) => { if (intl) return tuitionOne(s, i); const u = usOf(s); return u ? (u.public ? (myState != null && myState === u.state ? u.tuition_in : u.tuition_out) ?? null : u.tuition_in ?? null) : null }
  // 한눈에 보기 — 값이 있는 학교가 2곳 이상일 때만
  const top = (val: (s: School, i: number) => number | null, low = false) => { const r = order(val).filter((x) => x.v != null); return r.length >= 2 ? (low ? r[r.length - 1] : r[0]) : null }
  const glance = [
    (() => { const x = top(myTuition, true); return x && { k: 'tuition', label: intl || myState == null ? t('학비가 가장 낮은 곳', 'Lowest tuition') : t('내가 낼 학비가 가장 낮은 곳', 'Lowest tuition for you'), value: usd(x.v!), s: x.s, i: x.i } })(),
    (() => { const x = top((s) => (hasSat(s) ? mid(s) : null)); return x && { k: 'sat', label: t('SAT 범위가 가장 높은 곳', 'Highest SAT range'), value: `${x.s.sat_mid50_low}–${x.s.sat_mid50_high}`, s: x.s, i: x.i } })(),
    (() => { const x = top((s) => usOf(s)?.grad_rate ?? null); return x && { k: 'grad', label: t('졸업률이 가장 높은 곳', 'Highest graduation rate'), value: `${x.v}%`, s: x.s, i: x.i } })(),
    (() => { const x = top((s) => usOf(s)?.earnings_10yr ?? null); return x && { k: 'earn', label: t('입학 10년 뒤 소득이 가장 높은 곳', 'Highest earnings 10 years after entry'), value: kUsd(x.v!), s: x.s, i: x.i } })(),
  ].filter((g): g is { k: string; label: string; value: string; s: School; i: number } => !!g)
  // 비교하는 학교가 하나라도 순위 목록에 있는 전공만, 내 전공을 맨 위로
  const ladderRows = majorKeys.filter((k) => !myKeys.includes(k) && RANKINGS[k].items.some((x) => schools.some((s) => s.id === x.school_id)))
  const edition = RANKINGS[majorKeys[0]]?.edition ?? null
  const noStats = mine.loaded && mine.sat == null && mine.gpa == null
  const posChip = (s: School) => {
    if (mine.sat == null || !hasSat(s)) return null
    const [cls, label] = mine.sat < s.sat_mid50_low! ? ['bg-amber-100 text-amber-800', t('범위 아래', 'Below range')] : mine.sat > s.sat_mid50_high! ? ['bg-emerald-100 text-emerald-800', t('범위 위', 'Above range')] : ['bg-blue-100 text-blue-800', t('범위 안', 'In range')]
    return <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold ${cls}`}>{label}</span>
  }

  // 전공 하나의 순위를 한 줄로 — 왼쪽 칸일수록 순위가 높고, 학교 로고가 자기 순위 칸에 놓임
  const ladderRow = (k: string) => {
    const items = RANKINGS[k].items
    const cols = Math.min(10, Math.max(...items.map((x) => x.rank)))
    const hits = schools.map((s, i) => ({ s, i, rank: items.find((x) => x.school_id === s.id)?.rank ?? null }))
    const listed = hits.filter((h) => h.rank != null).sort((a, b) => a.rank! - b.rank!)
    const missing = hits.filter((h) => h.rank == null)
    const best = listed[0]
    return (
      <div key={k} data-ladder-row={k} className={`rounded-xl px-3 py-2.5 ${myKeys.includes(k) ? 'bg-blue-50 ring-1 ring-blue-200' : 'bg-gray-50'}`}>
        <p className="flex flex-wrap items-center gap-x-1.5 text-[13px] font-bold text-gray-900">{mLabel(k)}{myKeys.includes(k) && <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">{t('내 전공', 'My major')}</span>}</p>
        {best && <p className="mt-0.5 text-[11.5px] text-gray-600">{t(`이 중 가장 높은 곳: ${short(best.s)} ${best.rank}위`, `Highest here: ${short(best.s)} #${best.rank}`)}</p>}
        <div className="mt-2 grid items-end gap-0.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }, (_, c) => {
            const here = listed.filter((h) => Math.min(h.rank!, cols) === c + 1)
            return (
              <div key={c} className="flex flex-col items-center gap-1">
                <div className="flex min-h-6 flex-col items-center justify-end gap-1">{here.map((h) => <span key={h.s.id} {...hotOn(h.s.id)} title={`${short(h.s)} · ${t(`${h.rank}위`, `#${h.rank}`)}`} className={`inline-flex rounded-md transition-[opacity,transform] duration-150 hover:scale-110 ${dim(h.s.id)} ${hot === h.s.id ? 'ring-2 ring-blue-400' : ''}`}><Mark s={h.s} i={h.i} size={24} num /></span>)}</div>
                <div className={`h-1.5 w-full rounded-full ${here.length > 0 ? 'bg-gray-400' : 'bg-gray-200'}`} />
                <span className={`text-[10px] tabular-nums ${here.length > 0 ? 'font-bold text-gray-900' : 'text-gray-400'}`}>{c + 1 === cols && items.some((x) => x.rank > cols) ? `${cols}+` : c + 1}</span>
              </div>
            )
          })}
        </div>
        <div className="mt-0.5 flex justify-between text-[10px] text-gray-400"><span>{t('← 순위 높음', '← higher rank')}</span><span>{t('위', 'rank')}</span></div>
        {missing.length > 0 && <p className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-gray-500">{t('상위권 목록에 없음:', 'Not on the top list:')}{missing.map((h) => <span key={h.s.id} className="inline-flex items-center gap-1 opacity-70"><Mark s={h.s} i={h.i} size={16} num /></span>)}</p>}
      </div>
    )
  }

  return (
    <div data-compare-charts className="flex flex-col gap-3">
      {/* 내 숫자 — 없으면 적으러 가는 안내 */}
      {mine.loaded && (mine.sat != null || mine.gpa != null ? (
        <div data-my-stats className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-blue-50 px-3.5 py-2.5 text-[13px] text-blue-900">
          <span className="font-semibold">{t('그래프에 겹쳐 보는 내 숫자', 'Your numbers on the charts')}</span>
          {mine.gpa != null && <span>UW GPA <strong className="tabular-nums">{mine.gpa.toFixed(2)}</strong></span>}
          {mine.sat != null && <span>SAT <strong className="tabular-nums">{mine.sat}</strong>{mine.satIsBand && <span className="text-blue-700">{t(' (점수대 가운데 값)', ' (band midpoint)')}</span>}</span>}
          {userId && (mine.gpa == null || mine.sat == null || mine.satIsBand) && (
            <button onClick={() => navigate(mine.gpa == null ? '/app/education' : '/app/testing')} className="font-semibold text-blue-700 underline">
              {mine.gpa == null ? t('성적도 적으면 GPA 그래프에 표시돼요 →', 'Add grades to see your GPA →') : t('SAT 점수를 적으면 정확한 위치가 나와요 →', 'Add your SAT score for an exact position →')}
            </button>
          )}
        </div>
      ) : (
        <div data-my-stats-empty className="rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/60 px-4 py-3.5">
          <p className="flex items-center gap-1.5 text-sm font-bold text-gray-900"><PencilLine size={16} className="text-blue-600" />{t('내 성적과 SAT를 적으면 그래프에 내 위치가 표시돼요', 'Add your grades and SAT to see where you stand')}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-gray-600">{t('지금은 학교 숫자만 보여요. 내 원서에 과목 성적과 시험 점수를 적어 두면, 학교 범위 위에 내 점수가 선으로 겹쳐져요.', 'You are seeing school numbers only. Once your grades and scores are in My App, your numbers appear as a line on each chart.')}</p>
          {userId ? (
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button onClick={() => navigate('/app/education')} className="rounded-lg bg-blue-600 px-3 py-2 text-[13px] font-semibold text-white active:bg-blue-700">{t('과목·성적 적기', 'Add courses & grades')}</button>
              <button onClick={() => navigate('/app/testing')} className="rounded-lg border-2 border-blue-600 bg-white px-3 py-2 text-[13px] font-semibold text-blue-700">{t('SAT 점수 적기', 'Add SAT score')}</button>
            </div>
          ) : (
            <button onClick={() => navigate('/')} className="mt-2.5 rounded-lg bg-blue-600 px-3 py-2 text-[13px] font-semibold text-white active:bg-blue-700">{t('무료로 시작하고 내 숫자 넣기', 'Start free and add your numbers')}</button>
          )}
        </div>
      ))}

      {/* 0) 한눈에 — 이 학교들 가운데 가장 ~한 곳 */}
      {glance.length >= 2 && (
        <section data-chart="glance" className="grid grid-cols-2 gap-2">
          {glance.map((g) => (
            <div key={g.k} {...hotOn(g.s.id)} className={`min-w-0 rounded-2xl border-2 bg-white px-3 py-2.5 transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:shadow-md ${hot === g.s.id ? 'border-blue-300' : 'border-gray-200'}`}>
              <p className="text-[11px] font-medium leading-tight text-gray-500">{g.label}</p>
              <p className="mt-1 text-[19px] font-bold leading-none tabular-nums text-gray-900">{g.value}</p>
              <p className="mt-1.5 flex min-w-0 items-center gap-1.5"><Mark s={g.s} i={g.i} size={18} /><span className="truncate text-[12px] font-medium text-gray-700">{short(g.s)}</span></p>
            </div>
          ))}
        </section>
      )}

      {/* 0-1) 내 전공으로 보기 — 설정에서 고른 희망 전공(1·2순위)의 순위와 '정해서 지원' 여부를 학교별로 */}
      {myMajors.length > 0 && (
        <Box id="my-major" icon={Trophy} title={t(`내 전공으로 보기 — ${myMajors.map((x) => majorLabel(x.m)).join(' · ')}`, `By your major — ${myMajors.map((x) => majorLabel(x.m)).join(' · ')}`)} hint={t('설정에서 고른 희망 전공 기준이에요. 그 전공의 순위와, 지원할 때 전공을 정해야 하는지를 학교마다 보여 줘요.', 'Based on the intended major in your settings: each school’s rank in that program and whether you must choose the major when you apply.')}>
          <div className="flex flex-col gap-5">
            {myMajors.map(({ m, key, da }, n) => {
              const items = key ? RANKINGS[key].items : []
              const rows = schools.map((s, i) => ({ s, i, rank: items.find((x) => x.school_id === s.id)?.rank ?? null }))
                .sort((a, b) => (a.rank == null ? (b.rank == null ? 0 : 1) : b.rank == null ? -1 : a.rank - b.rank))
              return (
                <div key={m} data-my-major={m}>
                  {myMajors.length > 1 && <p className="mb-1.5 text-xs font-semibold text-gray-500">{n === 0 ? t('1순위', '1st choice') : t('2순위', '2nd choice')} · {majorLabel(m)}</p>}
                  {key ? (<>
                    {key !== m && <p className="mb-1.5 text-[11.5px] leading-relaxed text-gray-500">{t(`이 전공만 따로 낸 순위는 없어서, 가장 가까운 '${mLabel(key)}' 순위로 보여 줘요.`, `There is no separate ranking for this major, so the closest list — ${mLabel(key)} — is shown.`)}</p>}
                    {rows.some((r) => r.rank != null) ? ladderRow(key) : <p className="rounded-xl bg-gray-50 px-3 py-2.5 text-[12.5px] text-gray-500">{t(`비교하는 학교 가운데 '${mLabel(key)}' 상위권 목록에 있는 곳이 없어요. 목록에 없다고 전공이 약하다는 뜻은 아니에요.`, `None of these schools are on the ${mLabel(key)} top list. That does not mean the programs are weak.`)}</p>}
                  </>) : <p className="rounded-xl bg-gray-50 px-3 py-2.5 text-[12.5px] leading-relaxed text-gray-500">{t('U.S. News가 이 전공은 학부 순위를 따로 내지 않아요. 아래에서 지원할 때 전공을 정해야 하는지만 확인하세요.', 'U.S. News does not publish an undergraduate ranking for this major. Below you can still see whether you must choose the major when applying.')}</p>}
                  <div className="mt-2.5 flex flex-col gap-1.5">
                    {rows.map(({ s, i, rank }) => {
                      const list = s.direct_admit_majors ?? []
                      const hit = da != null && list.includes(da)
                      return (
                        <div key={s.id} {...row(s.id, 'grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-2')}>
                          <Name s={s} i={i} num />
                          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
                            {key && (rank != null ? <span className="font-bold tabular-nums text-gray-900">{t(`${rank}위`, `#${rank}`)}</span> : <span className="text-gray-400">{t('상위권 목록에 없음', 'Not on the top list')}</span>)}
                            {hit ? <span className="w-fit rounded-full bg-amber-100 px-2 py-0.5 text-[11.5px] font-semibold text-amber-800">{t('이 전공은 정해서 지원해요', 'Direct admit to this major')}</span>
                              : list.length > 0 ? <span className="w-fit rounded-full bg-gray-100 px-2 py-0.5 text-[11.5px] font-medium text-gray-700">{t(`이 전공은 아니에요 · 다른 전공 ${list.length}개는 정해서 지원`, `Not this major · ${list.length} other majors are direct admit`)}</span>
                              : <span className="text-gray-400">{t('전공을 정하지 않고 지원할 수 있어요', 'You can apply without a set major')}</span>}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          <Source>{t(`정해서 지원하는 전공은 그 전공(단과대)으로 바로 뽑아서, 입학 뒤에 옮기기 어려울 수 있어요. 순위는 U.S. News가 공개한 전공별 상위권 목록만 있어서, 목록에 없다고 약하다는 뜻은 아니에요. 출처: U.S. News 학부 프로그램 랭킹${edition ? ` (${edition})` : ''}, 각 대학 입학처.`, `Direct-admit majors admit straight into the program or college, so switching later can be hard. Only the published U.S. News top lists are shown, so “not listed” does not mean weak. Sources: U.S. News undergraduate program rankings${edition ? ` (${edition})` : ''}; each admissions office.`)} {userId && <button onClick={() => navigate('/settings')} className="text-blue-600 underline">{t('희망 전공 바꾸기 →', 'Change your major →')}</button>}</Source>
        </Box>
      )}

      {/* 1) SAT 범위 + 내 점수 */}
      <Box id="sat" icon={BarChart3} title={t('SAT 범위와 내 점수', 'SAT ranges and your score')} hint={t('막대는 합격생 가운데 50%의 점수 범위예요(학교 공식 발표).', 'Each bar is the middle 50% of admitted students (official school data).')}>
        <div className="flex flex-col gap-2.5">
          {order((s) => (hasSat(s) ? mid(s) : null)).map(({ s, i }) => (
            <div key={s.id} {...row(s.id, 'grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-2')}>
              <Name s={s} i={i} />
              {hasSat(s) ? (
                <div>
                  <div className="relative h-4">
                    <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-gray-100" />
                    <div className="absolute top-1/2 h-3 -translate-y-1/2 rounded-full" style={{ left: `${sx(s.sat_mid50_low!)}%`, width: `${Math.max(1.5, sx(s.sat_mid50_high!) - sx(s.sat_mid50_low!))}%`, background: INK }} />
                    {mine.sat != null && <div data-my-sat-line className="absolute -bottom-1 -top-1 w-0.5 rounded bg-gray-900" style={{ left: `calc(${sx(mine.sat)}% - 1px)` }} />}
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] tabular-nums text-gray-600">{s.sat_mid50_low}–{s.sat_mid50_high}{posChip(s)}</p>
                </div>
              ) : <p className="text-[12px] text-gray-400">{s.test_policy === 'test-free' ? t('시험 점수를 보지 않아요', 'Test-free') : t('미공개', 'Not disclosed')}</p>}
            </div>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-[minmax(0,7.5rem)_1fr] gap-2 text-[10.5px] tabular-nums text-gray-400"><span />{satSchools.length > 0 && <div className="flex justify-between"><span>{satMin}</span><span>{Math.round((satMin + 1600) / 2)}</span><span>1600</span></div>}</div>
        {mine.sat != null && <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-gray-600"><span className="inline-block h-3 w-0.5 rounded bg-gray-900" />{t(`검은 선 = 내 SAT ${mine.sat}`, `Black line = your SAT ${mine.sat}`)}</p>}
        <Source>{t('범위 위·안·아래는 점수 위치만 뜻해요. 합격 가능성이 아니에요. 출처: 각 대학 Common Data Set.', 'Above / in / below only describes where your score sits — not your chances. Source: each college’s Common Data Set.')}</Source>
      </Box>

      {/* 2) 평균 GPA + 내 UW GPA */}
      {gpaSchools.length > 0 && (
        <Box id="gpa" icon={BarChart3} title={t('신입생 평균 GPA와 내 UW GPA', 'Average freshman GPA and your UW GPA')} hint={t('4.0 만점으로 발표한 학교만 그렸어요. 학교마다 계산 방식이 달라서 참고용이에요.', 'Only schools that report on a 4.0 scale. Methods differ by school, so treat this as a rough guide.')}>
          <div className="flex flex-col gap-2.5">
            {order((s) => gpaOf(s)).map(({ s, i }) => {
              const g = gpaOf(s)
              return (
                <div key={s.id} {...row(s.id, 'grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-2')}>
                  <Name s={s} i={i} />
                  {g != null ? (
                    <div className="relative h-4">
                      <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-gray-100" />
                      <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white" style={{ left: `${gx(g)}%`, background: INK }} />
                      {mine.gpa != null && <div className="absolute -bottom-1 -top-1 w-0.5 rounded bg-gray-900" style={{ left: `calc(${gx(mine.gpa)}% - 1px)` }} />}
                    </div>
                  ) : <p className="text-[12px] text-gray-400">{s.avg_gpa != null ? t('가중(weighted) 평균만 발표', 'Weighted average only') : t('미공개', 'Not disclosed')}</p>}
                  <span className="w-9 text-right text-[12px] font-semibold tabular-nums text-gray-900">{g != null ? g.toFixed(2) : ''}</span>
                </div>
              )
            })}
          </div>
          <div className="mt-2 grid grid-cols-[minmax(0,7.5rem)_1fr_auto] gap-2 text-[10.5px] tabular-nums text-gray-400"><span /><div className="flex justify-between"><span>{gpaMin.toFixed(1)}</span><span>4.0</span></div><span className="w-9" /></div>
          {mine.gpa != null && <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-gray-600"><span className="inline-block h-3 w-0.5 rounded bg-gray-900" />{t(`검은 선 = 내 UW GPA ${mine.gpa.toFixed(2)}`, `Black line = your UW GPA ${mine.gpa.toFixed(2)}`)}</p>}
          <Source>{t('출처: 각 대학 Common Data Set·입학처 발표.', 'Source: each college’s Common Data Set or admissions office.')}</Source>
        </Box>
      )}

      {/* 3) 산점도 — 합격률 × SAT */}
      {points.length > 0 && (
        <Box id="scatter" icon={ScatterChart} title={t('합격률과 SAT 한눈에 (산점도)', 'Admit rate vs. SAT (scatter)')} hint={t(`점 하나가 학교 하나예요. 오른쪽일수록 SAT가 높고, 아래일수록 합격률이 낮아요. 회색 점은 사이트의 다른 학교예요.`, 'Each dot is a school. Further right = higher SAT; lower = lower admit rate. Gray dots are other schools on the site.')}>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('합격률과 SAT 산점도', 'Scatter of admit rate and SAT')}>
            {[5, 10, 25, 50, 75, 100].map((r) => (
              <g key={r} className="text-gray-400">
                <line x1={L} x2={W - R} y1={py(r)} y2={py(r)} stroke="currentColor" strokeOpacity={0.22} strokeWidth={0.6} />
                <text x={L - 4} y={py(r) + 3} textAnchor="end" fontSize={8.5} fill="currentColor">{r}%</text>
              </g>
            ))}
            {[1000, 1200, 1400, 1600].map((v) => (
              <g key={v} className="text-gray-400">
                <line x1={px(v)} x2={px(v)} y1={T} y2={H - B} stroke="currentColor" strokeOpacity={0.22} strokeWidth={0.6} />
                <text x={px(v)} y={H - B + 11} textAnchor="middle" fontSize={8.5} fill="currentColor">{v}</text>
              </g>
            ))}
            <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" fontSize={8.5} className="text-gray-500" fill="currentColor">{t('SAT 중간 50%의 가운데 값', 'Midpoint of SAT middle 50%')}</text>
            <text x={4} y={11} fontSize={8.5} className="text-gray-500" fill="currentColor">↑ {intl ? t('합격률(국제학생 우선)', 'Admit rate (intl. where known)') : t('합격률', 'Admit rate')}</text>
            {cloud.map((s) => <circle key={s.id} cx={px(mid(s))} cy={py(rateOf(s)!)} r={2.2} className="text-gray-400 transition-[fill-opacity] hover:[fill-opacity:1]" fill="currentColor" fillOpacity={0.35}><title>{`${short(s)} · SAT ${s.sat_mid50_low}–${s.sat_mid50_high} · ${rateOf(s)}%`}</title></circle>)}
            {mine.sat != null && (
              <g className="text-gray-900">
                <line data-my-sat-scatter x1={px(mine.sat)} x2={px(mine.sat)} y1={T} y2={H - B} stroke="currentColor" strokeWidth={1.2} strokeDasharray="4 3" />
                <text x={Math.min(W - R - 2, px(mine.sat) + 3)} y={T + 8} fontSize={8.5} fontWeight={700} fill="currentColor" textAnchor={px(mine.sat) > W - 60 ? 'end' : 'start'} dx={px(mine.sat) > W - 60 ? -6 : 0}>{t('내 SAT', 'Your SAT')}</text>
              </g>
            )}
            {points.map(({ s, i }) => (
              <g key={s.id} data-point={s.id} {...hotOn(s.id)} className={`cursor-pointer transition-opacity duration-150 ${dim(s.id)}`}>
                <circle cx={px(mid(s))} cy={py(rateOf(s)!)} r={11} fill="#fff" stroke={PIN} strokeWidth={2.5} />
                <text x={px(mid(s))} y={py(rateOf(s)!) + 3} textAnchor="middle" fontSize={9} fontWeight={700} fill={PIN}>{i + 1}</text>
                <foreignObject x={px(mid(s)) - 7} y={py(rateOf(s)!) - 7} width={14} height={14}><SchoolLogo schoolId={s.id} name={s.name} size={14} /></foreignObject>
                <circle cx={px(mid(s)) + 9} cy={py(rateOf(s)!) + 8} r={5} fill={PIN} stroke="#fff" strokeWidth={1} />
                <text x={px(mid(s)) + 9} y={py(rateOf(s)!) + 10.5} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#fff">{i + 1}</text>
              </g>
            ))}
            {points.filter(({ s }) => s.id === hot).map(({ s }) => {
              const x = px(mid(s)), y = py(rateOf(s)!)
              const l1 = short(s), l2 = `SAT ${s.sat_mid50_low}–${s.sat_mid50_high} · ${t('합격률', 'Admit')} ${rateOf(s)}%`
              const w = Math.max(l1.length * (/[가-힣]/.test(l1) ? 9.5 : 5.4), l2.length * 4.6) + 14
              const bx = Math.max(L, Math.min(W - R - w, x - w / 2)), by = y - 46 < T - 20 ? y + 16 : y - 46
              return (
                <g key={s.id} data-point-tip pointerEvents="none">
                  <circle cx={x} cy={y} r={13.5} fill="none" stroke={INK} strokeWidth={2} />
                  <rect x={bx} y={by} width={w} height={30} rx={6} fill="#0f172a" />
                  <text x={bx + 7} y={by + 12.5} fontSize={9.5} fontWeight={700} fill="#fff">{l1}</text>
                  <text x={bx + 7} y={by + 24} fontSize={8.5} fill="#cbd5e1">{l2}</text>
                </g>
              )
            })}
          </svg>
          <div className="mt-2 flex flex-col gap-1.5">
            {schools.map((s, i) => { const on = hasSat(s) && rateOf(s) != null; return (
              <p key={s.id} {...row(s.id, 'flex items-center gap-2 text-[12px] text-gray-700')}><Mark s={s} i={i} size={18} num /><span className="min-w-0 truncate">{short(s)}</span>{rateOf(s) != null && <span className="shrink-0 font-semibold tabular-nums text-gray-900">{rateOf(s)}%</span>}{!on && <span className="shrink-0 text-[11px] text-gray-400">{t('SAT 범위가 없어 점 없음', 'no SAT range, no dot')}</span>}</p>
            ) })}
          </div>
          <Source>{t('학교의 위치만 보여 주는 그림이에요 — 합격 가능성을 뜻하지 않아요. 출처: 각 대학 Common Data Set.', 'This only shows where schools sit — it says nothing about your chances. Source: each college’s Common Data Set.')}</Source>
        </Box>
      )}

      {/* 4-0) 학비만 — 주립대는 주 거주자 → 타주를 한 줄에 점 두 개로(덤벨), 나머지는 막대 */}
      <Box id="tuition" icon={Banknote} title={intl ? t('1년 학비 (수업료)', 'Yearly tuition') : t('1년 학비 (수업료) — 주 거주자와 타주', 'Yearly tuition — in-state vs. out-of-state')} hint={intl ? t('기숙사·식비를 뺀 수업료예요. 높은 순서로 놓았어요. 주립대는 다른 주·국제학생이 내는 학비예요.', 'Tuition only, without housing or food, highest first. Public universities show the nonresident rate.') : t('기숙사·식비를 뺀 수업료예요. 주립대는 그 주에 사는 학생과 다른 주 학생의 학비가 달라서, 두 점 사이가 멀수록 차이가 커요.', 'Tuition only, without housing or food. At public universities the two dots are the resident and nonresident rates; the wider the gap, the bigger the difference.')}>
        {intl ? (
          <div className="flex flex-col gap-2">
            {order((s, i) => tuitionOne(s, i)).map(({ s, i, v }) => <BarRow key={s.id} row={row} s={s} i={i} value={v} max={maxTuition} label={v != null ? `${usd(v)}${costs[i]?.tuition == null ? '*' : ''}` : ''} />)}
            {schools.some((s, i) => costs[i]?.tuition == null && tuitionOne(s, i) != null) && <p className="text-[11px] text-gray-500">{t('* 학교 공식 비용표가 없어 미 교육부 자료의 타주 학비를 썼어요.', '* No official cost sheet on file; this is the out-of-state tuition from the U.S. Dept. of Education.')}</p>}
          </div>
        ) : !us ? <p className="text-sm text-gray-400">{t('불러오는 중…', 'Loading…')}</p> : (
          <div className="flex flex-col gap-3">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-gray-600">
              <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ background: INK }} />{t('주 거주자 학비 (사립은 모두 같음)', 'In-state (private: same for all)')}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-[3px] bg-white" style={{ borderColor: INK }} />{t('타주 학비', 'Out-of-state')}</span>
            </p>
            {order((s, i) => myTuition(s, i)).map(({ s, i }) => {
              const u = usOf(s)
              const tin = u?.tuition_in ?? null, tout = u?.public ? u.tuition_out ?? null : null
              const mineIn = !!u?.public && myState != null && myState === u.state
              const mineOut = !!u?.public && myState != null && myState !== u.state
              const tx = (v: number) => Math.max(0, Math.min(100, (v / maxTuition) * 100))
              return (
                <div key={s.id} {...row(s.id, 'grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-2')}>
                  <Name s={s} i={i} />
                  {tin == null ? <p className="text-[12px] text-gray-400">{t('미공개', 'Not disclosed')}</p> : (
                    <div>
                      <div className="relative mx-2 h-5">
                        <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-gray-100" />
                        {tout != null && <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full" style={{ left: `${tx(tin)}%`, width: `${Math.max(0, tx(tout) - tx(tin))}%`, background: INK_SOFT }} />}
                        {tout != null && <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] bg-white" style={{ left: `${tx(tout)}%`, borderColor: INK }} />}
                        <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white" style={{ left: `${tx(tin)}%`, background: INK }} />
                      </div>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11.5px] tabular-nums text-gray-600">
                        {tout != null ? (<>
                          <span className={mineIn ? 'font-bold text-gray-900' : ''}>{t(`${u!.state}주 거주자 ${usd(tin)}`, `${u!.state} resident ${usd(tin)}`)}</span>
                          <span className="text-gray-400">→</span>
                          <span className={mineOut ? 'font-bold text-gray-900' : ''}>{t(`타주 ${usd(tout)}`, `out-of-state ${usd(tout)}`)}</span>
                          {(mineIn || mineOut) && <span className="rounded-full bg-gray-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">{mineIn ? t('나는 주 거주자', 'You: resident') : t('나는 타주', 'You: out-of-state')}</span>}
                        </>) : <><span className="font-bold text-gray-900">{usd(tin)}</span><span>{u?.public ? '' : t('사립', 'Private')}</span></>}
                      </p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
        <Source>{intl ? t('출처: 각 대학 공식 Cost of Attendance(수업료 + 필수 수수료).', 'Source: each college’s official Cost of Attendance (tuition + required fees).') : t('출처: 미국 교육부 College Scorecard(수업료 + 필수 수수료).', 'Source: U.S. Dept. of Education College Scorecard (tuition + required fees).')}</Source>
      </Box>

      {/* 4) 1년 비용 — 국제학생: 학비 + 생활비를 이어 붙인 막대 / 시민권·영주권자: 정가(옅은 막대) 안에 평균 실제 부담액(진한 막대) */}
      <Box id="cost" icon={Wallet} title={intl ? t('1년 총비용 (국제학생 기준 정가)', 'Total yearly cost (international sticker price)') : t('1년 총비용과 평균 실제 부담액', 'Total yearly cost and average net price')} hint={intl ? t('학비에 기숙사·식비·교재·기타를 더한 금액이에요. 장학금을 받기 전이에요.', 'Tuition plus housing, food, books and other costs, before any aid.') : t('옅은 막대가 정가, 그 안의 진한 막대가 보조금·장학금을 뺀 평균 실제 부담액이에요.', 'The light bar is the sticker price; the dark bar inside is the average net price after grants and scholarships.')}>
        {intl ? (
          <div className="flex flex-col gap-2">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-gray-600">
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm" style={{ background: INK }} />{t('학비·수수료', 'Tuition & fees')}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm" style={{ background: INK_SOFT }} />{t('기숙사·식비·교재·기타', 'Housing, food, books, other')}</span>
            </p>
            {order((_s, i) => costs[i]?.total ?? null).map(({ s, i }) => {
              const c = costs[i]
              const tf = (c?.tuition ?? 0) + (c?.fees ?? 0)
              return (
                <div key={s.id} {...row(s.id, 'grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-2')}>
                  <Name s={s} i={i} />
                  <div className="flex h-3 gap-0.5">
                    {c?.total != null ? (<>
                      <div className="h-full rounded-l-full rounded-r-sm" style={{ width: `${(tf / maxCost) * 100}%`, background: INK }} />
                      <div className="h-full rounded-l-sm rounded-r-full" style={{ width: `${((c.total - tf) / maxCost) * 100}%`, background: INK_SOFT }} />
                    </>) : <div className="h-full w-full rounded-full bg-gray-100" />}
                  </div>
                  <span className={`w-16 text-right text-[12px] tabular-nums ${c?.total != null ? 'font-semibold text-gray-900' : 'text-gray-400'}`}>{c?.total != null ? usd(c.total) : t('미공개', 'n/a')}</span>
                </div>
              )
            })}
          </div>
        ) : !us ? <p className="text-sm text-gray-400">{t('불러오는 중…', 'Loading…')}</p> : (
          <div className="flex flex-col gap-3">
            {order((s) => usOf(s)?.net_price ?? usOf(s)?.coa ?? null).map(({ s, i }) => {
              const u = usOf(s)
              return (
                <div key={s.id} {...row(s.id, 'grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-2')}>
                  <Name s={s} i={i} />
                  {u?.coa != null ? (
                    <div>
                      <div className="relative h-4">
                        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(u.coa / maxUs) * 100}%`, background: INK_SOFT }} />
                        {u.net_price != null && <div className="absolute left-0 top-1/2 h-2 -translate-y-1/2 rounded-full" style={{ width: `${Math.max(2, (Math.max(0, u.net_price) / maxUs) * 100)}%`, background: INK }} />}
                      </div>
                      <p className="mt-0.5 text-[11.5px] tabular-nums text-gray-600">{u.net_price != null && <><span className="font-bold text-gray-900">{t(`실제 부담액 ${usd(u.net_price)}`, `Net price ${usd(u.net_price)}`)}</span><span className="text-gray-400"> · </span></>}{t(`정가 ${usd(u.coa)}`, `sticker ${usd(u.coa)}`)}{u.public && myState != null && u.state !== myState && <span className="font-bold text-amber-700"> ＊</span>}</p>
                    </div>
                  ) : <p className="text-[12px] text-gray-400">{t('미공개', 'Not disclosed')}</p>}
                </div>
              )
            })}
            {myState != null && schools.some((s) => usOf(s)?.public && usOf(s)!.state !== myState) && <p className="text-[11.5px] font-medium leading-relaxed text-amber-700">{t('＊ 표시한 주립대는 그 주에 사는 학생 기준이에요. 타주 학생인 나는 이보다 더 들어요(위 학비 그래프의 타주 학비 참고).', '＊ These public universities show resident figures. As an out-of-state student you would pay more (see out-of-state tuition above).')}</p>}
          </div>
        )}
        <Source>{intl ? t('출처: 각 대학 공식 Cost of Attendance. 주립대는 타주 학비 기준이에요.', 'Source: each college’s official Cost of Attendance. Public universities use nonresident tuition.') : t('주립대 정가는 주 거주자 기준이에요. 실제 부담액은 연방 학자금을 받은 신입생 평균이라, 우리 집 금액은 학교 계산기(Net Price Calculator)로 확인하세요. 출처: 미국 교육부 College Scorecard.', 'Public sticker prices are for residents. Net price is the average for first-year students who received federal aid, so check each school’s Net Price Calculator for your family. Source: U.S. Dept. of Education College Scorecard.')}</Source>
      </Box>

      {/* 5) 졸업 후 숫자 — 높은 순서 막대 */}
      {us && schools.some((s) => usOf(s)) && (
        <Box id="outcomes" icon={GraduationCap} title={t('졸업률·졸업 후 소득·빚', 'Graduation, earnings and debt')} hint={t('학교 전체 학생 평균이에요(전공별이 아니에요). 높은 순서로 놓았어요.', 'Whole-school averages, not by major. Highest first.')}>
          <p className="text-xs font-semibold text-gray-500">{t('6년 안에 졸업한 비율', 'Graduated within 6 years')}</p>
          <div className="mt-1.5 flex flex-col gap-1.5">{order((s) => usOf(s)?.grad_rate ?? null).map(({ s, i, v }) => <BarRow key={s.id} row={row} s={s} i={i} value={v} max={100} label={`${v}%`} />)}</div>
          <p className="mt-4 text-xs font-semibold text-gray-500">{t('졸업 후 소득과 졸업할 때 빚', 'Earnings after college vs. debt at graduation')}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-gray-600">
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ background: INK }} />{t('입학 10년 뒤 중간 소득 (1년)', 'Median earnings 10 yrs after entry (per year)')}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ background: NEUTRAL }} />{t('졸업할 때 빚 (중간값)', 'Median debt at graduation')}</span>
          </p>
          <div data-earn-debt className="mt-2 flex flex-col gap-2.5">
            {order((s) => usOf(s)?.earnings_10yr ?? null).map(({ s, i }) => {
              const e = usOf(s)?.earnings_10yr ?? null, d = usOf(s)?.median_debt ?? null
              const ex = (v: number) => Math.max(0, Math.min(100, (v / Math.max(maxEarn, maxDebt)) * 100))
              return (
                <div key={s.id} {...row(s.id, 'grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-2')}>
                  <Name s={s} i={i} />
                  {e == null && d == null ? <p className="text-[12px] text-gray-400">{t('미공개', 'Not disclosed')}</p> : (
                    <div>
                      <div className="relative mx-2 h-5">
                        <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-gray-100" />
                        {e != null && d != null && <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-gray-200" style={{ left: `${Math.min(ex(d), ex(e))}%`, width: `${Math.abs(ex(e) - ex(d))}%` }} />}
                        {d != null && <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white" style={{ left: `${ex(d)}%`, background: NEUTRAL }} />}
                        {e != null && <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white" style={{ left: `${ex(e)}%`, background: INK }} />}
                      </div>
                      <p className="mt-0.5 text-[11.5px] tabular-nums text-gray-600">{e != null && <span className="font-bold text-gray-900">{t(`소득 ${kUsd(e)}`, `Earnings ${kUsd(e)}`)}</span>}{e != null && d != null && <span className="text-gray-400"> · </span>}{d != null && t(`빚 ${kUsd(d)}`, `debt ${kUsd(d)}`)}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <Source>{t('연방 학자금을 받은 학생 기준이라 국제학생은 대부분 빠져 있어요. 출처: 미국 교육부 College Scorecard.', 'Based on students who received federal aid, so most international students are not included. Source: U.S. Dept. of Education College Scorecard.')}</Source>
        </Box>
      )}

      {/* 6) 전공 순위 — 전공마다 한 줄: 왼쪽 칸일수록 순위가 높고, 학교 로고가 자기 순위 칸에 놓임 */}
      <Box id="major" icon={Trophy} title={myMajors.length > 0 ? t('다른 전공 순위', 'Other program rankings') : t('전공 순위 비교', 'Program rankings')} hint={t('전공마다 한 줄이에요. 로고가 왼쪽에 있을수록 그 전공 순위가 높아요.', 'One row per major. The further left a logo sits, the higher that program ranks.')}>
        {myMajors.length === 0 && userId && <p data-major-prompt className="mb-3 rounded-xl bg-blue-50 px-3 py-2.5 text-[12.5px] leading-relaxed text-blue-900">{t('설정에서 희망 전공을 고르면, 그 전공 기준 비교가 맨 위에 따로 나와요.', 'Pick an intended major in settings to get a comparison for that major at the top.')} <button onClick={() => navigate('/settings')} className="font-semibold text-blue-700 underline">{t('전공 고르기 →', 'Pick a major →')}</button></p>}
        {ladderRows.length === 0 ? (
          <p className="text-sm text-gray-500">{myMajors.length > 0 ? t('다른 전공의 상위권 목록에는 비교하는 학교가 없어요.', 'These schools are not on the other program top lists.') : t('비교하는 학교 가운데 U.S. News 전공 순위(상위권 목록)에 있는 곳이 없어요. 목록에 없다고 전공이 약하다는 뜻은 아니에요.', 'None of these schools appear on the published U.S. News program top lists. That does not mean the programs are weak.')}</p>
        ) : (
          <div data-major-ladder className="flex flex-col gap-3.5">
            {(showAllMajors ? ladderRows : ladderRows.slice(0, 4)).map(ladderRow)}
            {ladderRows.length > 4 && <button data-more-majors onClick={() => setShowAllMajors((v) => !v)} className="rounded-lg border-2 border-gray-200 bg-white px-3 py-2 text-[13px] font-semibold text-gray-700 active:bg-gray-50">{showAllMajors ? t('접기', 'Show less') : t(`다른 전공 ${ladderRows.length - 4}개 더 보기`, `Show ${ladderRows.length - 4} more majors`)}</button>}
          </div>
        )}
        {myMajors.length === 0 && schools.some((s) => (s.direct_admit_majors ?? []).length > 0) && (
          <div data-direct-admit className="mt-4">
            <p className="text-xs font-semibold text-gray-500">{t('지원할 때 전공을 정해야 하나요?', 'Do you choose a major when you apply?')}</p>
            <div className="mt-1.5 flex flex-col gap-1.5">
              {schools.map((s, i) => {
                const list = s.direct_admit_majors ?? []
                return (
                  <div key={s.id} {...row(s.id, 'grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-2')}>
                    <Name s={s} i={i} />
                    {list.length > 0 ? <span className="w-fit rounded-full bg-gray-100 px-2 py-0.5 text-[11.5px] font-medium text-gray-700">{t(`${list.length}개 전공은 정해서 지원해요`, `${list.length} majors are direct admit`)}</span>
                      : <span className="text-[12px] text-gray-400">{t('전공을 정하지 않고 지원할 수 있어요', 'You can apply without a set major')}</span>}
                  </div>
                )
              })}
            </div>
            <p className="mt-1 text-[11px] text-gray-400">{t('정해서 지원하는 전공은 그 전공(단과대)으로 바로 뽑아서, 입학 뒤에 옮기기 어려울 수 있어요. 어떤 전공인지는 학교 상세 화면에 있어요. 출처: 각 대학 입학처.', 'Direct-admit majors admit straight into the program or college, so switching later can be hard. Each school page lists them. Source: each admissions office.')}</p>
          </div>
        )}
        <Source>{t(`U.S. News가 공개한 전공별 상위권 목록(전공마다 10곳 안팎)만 있어서, 목록에 없다고 그 전공이 약하다는 뜻은 아니에요. 출처: U.S. News 학부 프로그램 랭킹${edition ? ` (${edition})` : ''}.`, `Only the published U.S. News top lists (about 10 schools per major) are shown, so “not listed” does not mean a weak program. Source: U.S. News undergraduate program rankings${edition ? ` (${edition})` : ''}.`)} <button onClick={() => navigate('/majors')} className="text-blue-600 underline">{t('전공 둘러보기 →', 'Explore majors →')}</button></Source>
      </Box>

      {/* 7) 위치 */}
      <Box id="location" icon={MapPin} title={t('위치', 'Location')} hint={t('학교가 어디에 있는지 지도에서 한눈에 보세요.', 'See where each school is on the map.')}>
        <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-gray-100" />}><CompareMap schools={schools} hot={hot} onHot={setHot} /></Suspense>
        <div className="mt-2 flex flex-col gap-2">
          {schools.map((s, i) => {
            const st = s.state ?? usOf(s)?.state ?? null
            const stName = st ? US_STATES.find(([c]) => c === st)?.[1] ?? st : null
            const reg = schoolRegion(s)
            const u = usOf(s)
            return (
              <div key={s.id} {...row(s.id, 'grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-2')}>
                <Name s={s} i={i} num />
                <p className="text-[12.5px] leading-snug text-gray-700">
                  <span className="font-semibold text-gray-900">{[s.city, stName].filter(Boolean).join(', ') || t('위치 정보 없음', 'No location data')}</span>
                  {reg && <span className="text-gray-500"> · {regionLabels[reg]}</span>}
                  {u && <span className="text-gray-500"> · {u.public ? t('주립', 'Public') : t('사립', 'Private')}</span>}
                  {s.ugds != null && <span className="text-gray-500"> · {t(`학부생 ${s.ugds.toLocaleString('en-US')}명`, `${s.ugds.toLocaleString('en-US')} undergrads`)}</span>}
                  {myState != null && st === myState && <span className="ml-1 whitespace-nowrap rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-800">{t('내 주', 'My state')}</span>}
                </p>
              </div>
            )
          })}
        </div>
        <Source>{t('출처: 미국 교육부 College Scorecard.', 'Source: U.S. Dept. of Education College Scorecard.')} <button onClick={() => navigate('/map')} className="text-blue-600 underline">{t('전체 대학 지도 →', 'Full college map →')}</button></Source>
      </Box>

      {noStats && userId && <p className="text-center text-xs text-gray-400">{t('성적·시험 점수는 내 원서에서만 적어요.', 'Grades and scores are entered in My App.')}</p>}
    </div>
  )
}
