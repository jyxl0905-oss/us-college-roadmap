import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { BarChart3, ScatterChart, Wallet, GraduationCap, Trophy, PencilLine, MapPin, Banknote } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import type { School } from '../lib/types'
import type { ProfileRow } from '../lib/profile'
import { loadSchools } from '../lib/schoolsCache'
import { satBandMid } from '../lib/score'
import { bestSat, loadAppRecords } from '../app/appData'
import { computeGpa } from '../app/gpa'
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
export const COMPARE_COLORS = ['#2563eb', '#f59e0b', '#059669', '#7c3aed', '#e11d48', '#0891b2']
// 순위 목록에만 있는 세부 전공 이름
const mLabel = (k: string) => (k === 'engineering_mechanical' ? t('기계공학 (Mechanical Engineering)', 'Mechanical Engineering') : k === 'engineering_electrical' ? t('전기·전자공학 (Electrical Engineering)', 'Electrical Engineering') : majorLabel(k))
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const kUsd = (n: number) => `$${Math.round(n / 1000)}K`
const short = (s: School) => t(s.name_ko ?? s.name, s.name).replace(/\s*\(.*?\)\s*/g, '').replace(/^University of California, /, 'UC ')

interface Mine { gpa: number | null; sat: number | null; satIsBand: boolean; loaded: boolean }
function useMine(userId: string | null, profile: ProfileRow | null): Mine {
  const [m, setM] = useState<Mine>({ gpa: null, sat: null, satIsBand: false, loaded: !userId })
  useEffect(() => {
    let off = false
    const band = profile && profile.sat_status === 'taken' && profile.sat_band ? satBandMid[profile.sat_band] ?? null : null
    if (!userId) { setM({ gpa: null, sat: band, satIsBand: band != null, loaded: true }); return }
    loadAppRecords(userId).then((r) => {
      if (off) return
      const g = computeGpa(r.courses)
      const s = bestSat(r.tests)
      const sat = s?.total != null ? Number(s.total) : null
      setM({ gpa: g ? g.unweighted : null, sat: sat ?? band, satIsBand: sat == null && band != null, loaded: true })
    }).catch(() => { if (!off) setM({ gpa: null, sat: band, satIsBand: band != null, loaded: true }) })
    return () => { off = true }
  }, [userId, profile?.sat_band, profile?.sat_status]) // eslint-disable-line react-hooks/exhaustive-deps
  return m
}

function Box({ icon: Icon, title, hint, children, id }: { icon: typeof BarChart3; title: string; hint?: string; children: React.ReactNode; id: string }) {
  return (
    <section data-chart={id} className="rounded-2xl border-2 border-gray-200 bg-white px-4 py-4">
      <h2 className="flex items-center gap-1.5 text-[15px] font-bold text-gray-900"><Icon size={17} strokeWidth={2} className="shrink-0 text-blue-600" />{title}</h2>
      {hint && <p className="mt-0.5 text-xs leading-relaxed text-gray-500">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  )
}
// 학교 로고 + 그래프 색 번호 (로고를 못 불러오면 색 번호만 보임)
const Mark = ({ s, i, size = 26 }: { s: School; i: number; size?: number }) => (
  <span className="relative inline-flex shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white" style={{ width: size, height: size, background: COMPARE_COLORS[i % COMPARE_COLORS.length] }}>
    {i + 1}
    <span className="absolute inset-0"><SchoolLogo schoolId={s.id} name={s.name} size={size} /></span>
    <span className="absolute -bottom-1 -right-1 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full text-[9px] font-bold leading-none text-white ring-2 ring-white" style={{ background: COMPARE_COLORS[i % COMPARE_COLORS.length] }}>{i + 1}</span>
  </span>
)
const Name = ({ s, i }: { s: School; i: number }) => <span className="flex min-w-0 items-center gap-2"><Mark s={s} i={i} /><span className="line-clamp-2 break-keep text-[12.5px] font-medium leading-tight text-gray-800">{short(s)}</span></span>
const Source = ({ children }: { children: React.ReactNode }) => <p className="mt-2.5 text-[11px] leading-relaxed text-gray-400">{children}</p>

// 가로 막대 한 줄 (값이 없으면 '미공개')
function BarRow({ s, i, value, max, label, color }: { s: School; i: number; value: number | null; max: number; label: string; color?: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-2">
      <Name s={s} i={i} />
      <div className="h-3 overflow-hidden rounded-full bg-gray-100">{value != null && <div className="h-full rounded-full" style={{ width: `${Math.max(2, (value / max) * 100)}%`, background: color ?? COMPARE_COLORS[i % COMPARE_COLORS.length] }} />}</div>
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
  const myMajorKey = [profile?.major_primary, majorParent(profile?.major_primary ?? null)].find((k): k is string => !!k && !!RANKINGS[k]) ?? null
  const [showAllMajors, setShowAllMajors] = useState(false)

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

  // 비교하는 학교가 하나라도 순위 목록에 있는 전공만, 내 전공을 맨 위로
  const ladderRows = majorKeys.filter((k) => RANKINGS[k].items.some((x) => schools.some((s) => s.id === x.school_id))).sort((a, b) => (a === myMajorKey ? -1 : b === myMajorKey ? 1 : 0))
  const edition = RANKINGS[majorKeys[0]]?.edition ?? null
  const noStats = mine.loaded && mine.sat == null && mine.gpa == null
  const posChip = (s: School) => {
    if (mine.sat == null || !hasSat(s)) return null
    const [cls, label] = mine.sat < s.sat_mid50_low! ? ['bg-amber-100 text-amber-800', t('범위 아래', 'Below range')] : mine.sat > s.sat_mid50_high! ? ['bg-emerald-100 text-emerald-800', t('범위 위', 'Above range')] : ['bg-blue-100 text-blue-800', t('범위 안', 'In range')]
    return <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold ${cls}`}>{label}</span>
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

      {/* 1) SAT 범위 + 내 점수 */}
      <Box id="sat" icon={BarChart3} title={t('SAT 범위와 내 점수', 'SAT ranges and your score')} hint={t('막대는 합격생 가운데 50%의 점수 범위예요(학교 공식 발표).', 'Each bar is the middle 50% of admitted students (official school data).')}>
        <div className="flex flex-col gap-2.5">
          {schools.map((s, i) => (
            <div key={s.id} className="grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-2">
              <Name s={s} i={i} />
              {hasSat(s) ? (
                <div>
                  <div className="relative h-4">
                    <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-gray-100" />
                    <div className="absolute top-1/2 h-3 -translate-y-1/2 rounded-full" style={{ left: `${sx(s.sat_mid50_low!)}%`, width: `${Math.max(1.5, sx(s.sat_mid50_high!) - sx(s.sat_mid50_low!))}%`, background: COMPARE_COLORS[i % COMPARE_COLORS.length] }} />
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
            {schools.map((s, i) => {
              const g = gpaOf(s)
              return (
                <div key={s.id} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-2">
                  <Name s={s} i={i} />
                  {g != null ? (
                    <div className="relative h-4">
                      <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-gray-100" />
                      <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white" style={{ left: `${gx(g)}%`, background: COMPARE_COLORS[i % COMPARE_COLORS.length] }} />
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
            {cloud.map((s) => <circle key={s.id} cx={px(mid(s))} cy={py(rateOf(s)!)} r={2.2} className="text-gray-400" fill="currentColor" fillOpacity={0.35} />)}
            {mine.sat != null && (
              <g className="text-gray-900">
                <line data-my-sat-scatter x1={px(mine.sat)} x2={px(mine.sat)} y1={T} y2={H - B} stroke="currentColor" strokeWidth={1.2} strokeDasharray="4 3" />
                <text x={Math.min(W - R - 2, px(mine.sat) + 3)} y={T + 8} fontSize={8.5} fontWeight={700} fill="currentColor" textAnchor={px(mine.sat) > W - 60 ? 'end' : 'start'} dx={px(mine.sat) > W - 60 ? -6 : 0}>{t('내 SAT', 'Your SAT')}</text>
              </g>
            )}
            {points.map(({ s, i }) => (
              <g key={s.id}>
                <circle cx={px(mid(s))} cy={py(rateOf(s)!)} r={11} fill="#fff" stroke={COMPARE_COLORS[i % COMPARE_COLORS.length]} strokeWidth={2.5} />
                <text x={px(mid(s))} y={py(rateOf(s)!) + 3} textAnchor="middle" fontSize={9} fontWeight={700} fill={COMPARE_COLORS[i % COMPARE_COLORS.length]}>{i + 1}</text>
                <foreignObject x={px(mid(s)) - 7} y={py(rateOf(s)!) - 7} width={14} height={14}><SchoolLogo schoolId={s.id} name={s.name} size={14} /></foreignObject>
                <circle cx={px(mid(s)) + 9} cy={py(rateOf(s)!) + 8} r={5} fill={COMPARE_COLORS[i % COMPARE_COLORS.length]} stroke="#fff" strokeWidth={1} />
                <text x={px(mid(s)) + 9} y={py(rateOf(s)!) + 10.5} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#fff">{i + 1}</text>
              </g>
            ))}
          </svg>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
            {schools.map((s, i) => <span key={s.id} className="flex items-center gap-1.5 text-[11.5px] text-gray-700"><Mark s={s} i={i} size={18} />{short(s)}{rateOf(s) != null ? <span className="tabular-nums text-gray-500"> {rateOf(s)}%</span> : null}{!(hasSat(s) && rateOf(s) != null) && <span className="text-gray-400"> {t('(SAT 범위가 없어 그래프에 점이 없어요)', '(not plotted: no SAT range)')}</span>}</span>)}
          </div>
          <Source>{t('학교의 위치만 보여 주는 그림이에요 — 합격 가능성을 뜻하지 않아요. 출처: 각 대학 Common Data Set.', 'This only shows where schools sit — it says nothing about your chances. Source: each college’s Common Data Set.')}</Source>
        </Box>
      )}

      {/* 4-0) 학비만 */}
      <Box id="tuition" icon={Banknote} title={intl ? t('1년 학비 (수업료)', 'Yearly tuition') : t('1년 학비 (수업료) — 주 거주자·타주', 'Yearly tuition — in-state vs. out-of-state')} hint={intl ? t('기숙사·식비를 뺀 수업료예요. 주립대는 다른 주·국제학생이 내는 학비예요.', 'Tuition only, without housing or food. Public universities show the nonresident rate.') : t('기숙사·식비를 뺀 수업료예요. 주립대는 그 주에 사는 학생(진한 막대)과 다른 주 학생(옅은 막대)의 학비가 달라요.', 'Tuition only, without housing or food. At public universities residents (dark) and nonresidents (light) pay different rates.')}>
        <div className="flex flex-col gap-2.5">
          {schools.map((s, i) => {
            const c = costs[i], u = usOf(s)
            const col = COMPARE_COLORS[i % COMPARE_COLORS.length]
            const one = intl ? (c?.tuition != null ? c.tuition + (c.fees ?? 0) : u?.tuition_out ?? null) : u ? (u.public ? null : u.tuition_in) : null
            const fromScorecard = intl && c?.tuition == null && u?.tuition_out != null
            return (
              <div key={s.id} className="grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-2">
                <Name s={s} i={i} />
                {!intl && u?.public ? (
                  <div>
                    <div className="flex items-center gap-2"><div className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full" style={{ width: `${Math.max(2, ((u.tuition_in ?? 0) / maxTuition) * 100)}%`, background: col }} /></div><span className={`w-[4.5rem] text-right text-[12px] tabular-nums ${myState === u.state ? 'font-bold text-gray-900' : 'font-semibold text-gray-900'}`}>{usd(u.tuition_in ?? 0)}</span></div>
                    <div className="mt-1 flex items-center gap-2"><div className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full" style={{ width: `${Math.max(2, ((u.tuition_out ?? 0) / maxTuition) * 100)}%`, background: col, opacity: 0.4 }} /></div><span className="w-[4.5rem] text-right text-[11.5px] tabular-nums text-gray-500">{usd(u.tuition_out ?? 0)}</span></div>
                    <p className="mt-0.5 text-[11px] text-gray-500">{t(`주립 · 위: ${u.state}주 거주자 / 아래: 타주`, `Public · top: ${u.state} residents / bottom: out-of-state`)}{myState != null && (myState === u.state ? <span className="font-semibold text-emerald-700">{t(' · 나는 주 거주자 학비', ' · you pay the resident rate')}</span> : <span className="font-medium text-amber-700">{t(' · 나는 타주 학비', ' · you pay the out-of-state rate')}</span>)}</p>
                  </div>
                ) : one != null ? (
                  <div>
                    <div className="flex items-center gap-2"><div className="h-3 flex-1 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full" style={{ width: `${Math.max(2, (one / maxTuition) * 100)}%`, background: col }} /></div><span className="w-[4.5rem] text-right text-[12px] font-semibold tabular-nums text-gray-900">{usd(one)}</span></div>
                    {(fromScorecard || (!intl && u && !u.public)) && <p className="mt-0.5 text-[11px] text-gray-500">{fromScorecard ? t('미 교육부 자료의 타주 학비', 'Out-of-state tuition (U.S. Dept. of Education)') : t('사립 · 사는 주와 상관없이 같아요', 'Private · same for every state')}</p>}
                  </div>
                ) : <p className="text-[12px] text-gray-400">{t('미공개', 'Not disclosed')}</p>}
              </div>
            )
          })}
        </div>
        <Source>{intl ? t('출처: 각 대학 공식 Cost of Attendance(수업료 + 필수 수수료). 학교 공식 숫자가 없는 곳은 미 교육부 College Scorecard.', 'Source: each college’s official Cost of Attendance (tuition + required fees); where missing, U.S. Dept. of Education College Scorecard.') : t('출처: 미국 교육부 College Scorecard(수업료 + 필수 수수료).', 'Source: U.S. Dept. of Education College Scorecard (tuition + required fees).')}</Source>
      </Box>

      {/* 4) 1년 비용 */}
      <Box id="cost" icon={Wallet} title={intl ? t('1년 비용 (국제학생 기준 정가)', 'Yearly cost (international sticker price)') : t('1년 비용 (시민권·영주권자 기준)', 'Yearly cost (U.S. students)')} hint={intl ? t('학비·기숙사·식비·교재·기타를 더한 금액이에요. 장학금을 받기 전이에요.', 'Tuition, housing, food, books and other costs, before any aid.') : t('옅은 막대는 정가, 진한 막대는 보조금·장학금을 뺀 평균 실제 부담액이에요. 주립대는 그 주에 사는 학생 기준이에요.', 'Light bar = sticker price; dark bar = average net price after grants. Public universities show in-state students.')}>
        {intl ? (
          <div className="flex flex-col gap-2.5">
            {schools.map((s, i) => {
              const c = costs[i]
              return (
                <div key={s.id} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-2">
                  <Name s={s} i={i} />
                  <div className="flex h-3 overflow-hidden rounded-full bg-gray-100">
                    {c?.total != null && (<>
                      <div className="h-full" style={{ width: `${(((c.tuition ?? 0) + (c.fees ?? 0)) / maxCost) * 100}%`, background: COMPARE_COLORS[i % COMPARE_COLORS.length] }} />
                      <div className="h-full" style={{ width: `${((c.total - (c.tuition ?? 0) - (c.fees ?? 0)) / maxCost) * 100}%`, background: COMPARE_COLORS[i % COMPARE_COLORS.length], opacity: 0.45 }} />
                    </>)}
                  </div>
                  <span className={`w-16 text-right text-[12px] tabular-nums ${c?.total != null ? 'font-semibold text-gray-900' : 'text-gray-400'}`}>{c?.total != null ? usd(c.total) : t('미공개', 'n/a')}</span>
                </div>
              )
            })}
            <p className="text-[11px] text-gray-500">{t('진한 부분 = 학비·수수료, 옅은 부분 = 기숙사·식비·교재·기타', 'Dark = tuition & fees; light = housing, food, books and other')}</p>
          </div>
        ) : !us ? <p className="text-sm text-gray-400">{t('불러오는 중…', 'Loading…')}</p> : (
          <div className="flex flex-col gap-3">
            {schools.map((s, i) => {
              const u = usOf(s)
              const out = !!u?.public && myState != null && u.state !== myState
              return (
                <div key={s.id} className="grid grid-cols-[minmax(0,7.5rem)_1fr] items-start gap-2">
                  <Name s={s} i={i} />
                  {u?.coa != null ? (
                    <div>
                      <div className="flex items-center gap-2"><div className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full" style={{ width: `${(u.coa / maxUs) * 100}%`, background: COMPARE_COLORS[i % COMPARE_COLORS.length], opacity: 0.4 }} /></div><span className="w-16 text-right text-[11.5px] tabular-nums text-gray-500">{usd(u.coa)}</span></div>
                      {u.net_price != null && <div className="mt-1 flex items-center gap-2"><div className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full" style={{ width: `${Math.max(2, (Math.max(0, u.net_price) / maxUs) * 100)}%`, background: COMPARE_COLORS[i % COMPARE_COLORS.length] }} /></div><span className="w-16 text-right text-[12px] font-semibold tabular-nums text-gray-900">{usd(Math.max(0, u.net_price))}</span></div>}
                      {u.public && <p className={`mt-0.5 text-[11px] ${out ? 'font-medium text-amber-700' : 'text-gray-500'}`}>{t(`주립 · 주 거주자 학비 ${usd(u.tuition_in ?? 0)} · 타주 ${usd(u.tuition_out ?? 0)}`, `Public · in-state tuition ${usd(u.tuition_in ?? 0)} · out-of-state ${usd(u.tuition_out ?? 0)}`)}{out && t(' — 나는 타주 학생이라 더 들어요', ' — you would pay out-of-state')}</p>}
                    </div>
                  ) : <p className="text-[12px] text-gray-400">{t('미공개', 'Not disclosed')}</p>}
                </div>
              )
            })}
          </div>
        )}
        <Source>{intl ? t('출처: 각 대학 공식 Cost of Attendance. 주립대는 타주 학비 기준이에요.', 'Source: each college’s official Cost of Attendance. Public universities use nonresident tuition.') : t('출처: 미국 교육부 College Scorecard(연방 학자금을 받은 신입생 평균). 우리 집 금액은 학교 계산기(Net Price Calculator)로 확인하세요.', 'Source: U.S. Dept. of Education College Scorecard (first-year students receiving federal aid). Use each school’s Net Price Calculator for your family.')} <button onClick={() => navigate('/guide/cost')} className="text-blue-600 underline">{t('비용 가이드 →', 'Cost guide →')}</button></Source>
      </Box>

      {/* 5) 졸업 후 숫자 */}
      {us && schools.some((s) => usOf(s)) && (
        <Box id="outcomes" icon={GraduationCap} title={t('졸업률·졸업 후 소득·빚', 'Graduation, earnings and debt')} hint={t('학교 전체 학생 평균이에요(전공별이 아니에요).', 'Whole-school averages, not by major.')}>
          <p className="text-xs font-semibold text-gray-500">{t('6년 안에 졸업한 비율', 'Graduated within 6 years')}</p>
          <div className="mt-1.5 flex flex-col gap-1.5">{schools.map((s, i) => { const v = usOf(s)?.grad_rate ?? null; return <BarRow key={s.id} s={s} i={i} value={v} max={100} label={`${v}%`} /> })}</div>
          <p className="mt-3 text-xs font-semibold text-gray-500">{t('입학 10년 뒤 중간 소득 (1년)', 'Median earnings 10 years after entry')}</p>
          <div className="mt-1.5 flex flex-col gap-1.5">{schools.map((s, i) => { const v = usOf(s)?.earnings_10yr ?? null; return <BarRow key={s.id} s={s} i={i} value={v} max={maxEarn} label={v != null ? kUsd(v) : ''} /> })}</div>
          <p className="mt-3 text-xs font-semibold text-gray-500">{t('졸업할 때 빚 (중간값)', 'Median debt at graduation')}</p>
          <div className="mt-1.5 flex flex-col gap-1.5">{schools.map((s, i) => { const v = usOf(s)?.median_debt ?? null; return <BarRow key={s.id} s={s} i={i} value={v} max={maxDebt} label={v != null ? kUsd(v) : ''} /> })}</div>
          <Source>{t('연방 학자금을 받은 학생 기준이라 국제학생은 대부분 빠져 있어요. 출처: 미국 교육부 College Scorecard.', 'Based on students who received federal aid, so most international students are not included. Source: U.S. Dept. of Education College Scorecard.')}</Source>
        </Box>
      )}

      {/* 6) 전공 순위 — 전공마다 한 줄: 왼쪽 칸일수록 순위가 높고, 학교 로고가 자기 순위 칸에 놓임 */}
      <Box id="major" icon={Trophy} title={t('전공 순위 비교', 'Program rankings')} hint={t('전공마다 한 줄이에요. 로고가 왼쪽에 있을수록 그 전공 순위가 높아요.', 'One row per major. The further left a logo sits, the higher that program ranks.')}>
        {ladderRows.length === 0 ? (
          <p className="text-sm text-gray-500">{t('비교하는 학교 가운데 U.S. News 전공 순위(상위권 목록)에 있는 곳이 없어요. 목록에 없다고 전공이 약하다는 뜻은 아니에요.', 'None of these schools appear on the published U.S. News program top lists. That does not mean the programs are weak.')}</p>
        ) : (
          <div data-major-ladder className="flex flex-col gap-3.5">
            {(showAllMajors ? ladderRows : ladderRows.slice(0, 4)).map((k) => {
              const items = RANKINGS[k].items
              const cols = Math.min(10, Math.max(...items.map((x) => x.rank)))
              const hits = schools.map((s, i) => ({ s, i, rank: items.find((x) => x.school_id === s.id)?.rank ?? null }))
              const listed = hits.filter((h) => h.rank != null).sort((a, b) => a.rank! - b.rank!)
              const missing = hits.filter((h) => h.rank == null)
              const best = listed[0]
              return (
                <div key={k} data-ladder-row={k} className={`rounded-xl px-3 py-2.5 ${k === myMajorKey ? 'bg-blue-50 ring-1 ring-blue-200' : 'bg-gray-50'}`}>
                  <p className="flex flex-wrap items-center gap-x-1.5 text-[13px] font-bold text-gray-900">{mLabel(k)}{k === myMajorKey && <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">{t('내 전공', 'My major')}</span>}</p>
                  {best && <p className="mt-0.5 text-[11.5px] text-gray-600">{t(`이 중 가장 높은 곳: ${short(best.s)} ${best.rank}위`, `Highest here: ${short(best.s)} #${best.rank}`)}</p>}
                  <div className="mt-2 grid items-end gap-0.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                    {Array.from({ length: cols }, (_, c) => {
                      const here = listed.filter((h) => Math.min(h.rank!, cols) === c + 1)
                      return (
                        <div key={c} className="flex flex-col items-center gap-1">
                          <div className="flex min-h-6 flex-col items-center justify-end gap-1">{here.map((h) => <Mark key={h.s.id} s={h.s} i={h.i} size={24} />)}</div>
                          <div className={`h-1.5 w-full rounded-full ${here.length > 0 ? 'bg-gray-400' : 'bg-gray-200'}`} />
                          <span className={`text-[10px] tabular-nums ${here.length > 0 ? 'font-bold text-gray-900' : 'text-gray-400'}`}>{c + 1 === cols && items.some((x) => x.rank > cols) ? `${cols}+` : c + 1}</span>
                        </div>
                      )
                    })}
                  </div>
                  <div className="mt-0.5 flex justify-between text-[10px] text-gray-400"><span>{t('← 순위 높음', '← higher rank')}</span><span>{t('위', 'rank')}</span></div>
                  {missing.length > 0 && <p className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-gray-500">{t('상위권 목록에 없음:', 'Not on the top list:')}{missing.map((h) => <span key={h.s.id} className="inline-flex items-center gap-1 opacity-70"><Mark s={h.s} i={h.i} size={16} /></span>)}</p>}
                </div>
              )
            })}
            {ladderRows.length > 4 && <button data-more-majors onClick={() => setShowAllMajors((v) => !v)} className="rounded-lg border-2 border-gray-200 bg-white px-3 py-2 text-[13px] font-semibold text-gray-700 active:bg-gray-50">{showAllMajors ? t('접기', 'Show less') : t(`다른 전공 ${ladderRows.length - 4}개 더 보기`, `Show ${ladderRows.length - 4} more majors`)}</button>}
          </div>
        )}
        {schools.some((s) => (s.direct_admit_majors ?? []).length > 0) && (
          <div data-direct-admit className="mt-4">
            <p className="text-xs font-semibold text-gray-500">{t('지원할 때 전공을 정해야 하나요?', 'Do you choose a major when you apply?')}</p>
            <div className="mt-1.5 flex flex-col gap-1.5">
              {schools.map((s, i) => {
                const list = s.direct_admit_majors ?? []
                const mine = directAdmitParent(profile?.major_primary ?? null)
                const hit = mine != null && list.includes(mine)
                return (
                  <div key={s.id} className="grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-2">
                    <Name s={s} i={i} />
                    {hit ? <span className="w-fit rounded-full bg-amber-100 px-2 py-0.5 text-[11.5px] font-semibold text-amber-800">{t('내 전공은 정해서 지원해요', 'Your major is direct admit')}</span>
                      : list.length > 0 ? <span className="w-fit rounded-full bg-gray-100 px-2 py-0.5 text-[11.5px] font-medium text-gray-700">{mine ? t(`내 전공은 아니에요 · 다른 전공 ${list.length}개는 정해서 지원`, `Not your major · ${list.length} other majors are direct admit`) : t(`${list.length}개 전공은 정해서 지원해요`, `${list.length} majors are direct admit`)}</span>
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
        <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-gray-100" />}><CompareMap schools={schools} colors={COMPARE_COLORS} /></Suspense>
        <div className="mt-2 flex flex-col gap-2">
          {schools.map((s, i) => {
            const st = s.state ?? usOf(s)?.state ?? null
            const stName = st ? US_STATES.find(([c]) => c === st)?.[1] ?? st : null
            const reg = schoolRegion(s)
            const u = usOf(s)
            return (
              <div key={s.id} className="grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-2">
                <Name s={s} i={i} />
                <p className="text-[12.5px] leading-snug text-gray-700">
                  <span className="font-semibold text-gray-900">{[s.city, stName].filter(Boolean).join(', ') || t('위치 정보 없음', 'No location data')}</span>
                  {reg && <span className="text-gray-500"> · {regionLabels[reg]}</span>}
                  {u && <span className="text-gray-500"> · {u.public ? t('주립', 'Public') : t('사립', 'Private')}</span>}
                  {s.ugds != null && <span className="text-gray-500"> · {t(`학부생 ${s.ugds.toLocaleString('en-US')}명`, `${s.ugds.toLocaleString('en-US')} undergrads`)}</span>}
                  {myState != null && st === myState && <span className="ml-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-800">{t('내 주', 'My state')}</span>}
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
