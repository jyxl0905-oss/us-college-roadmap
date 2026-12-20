import { directAdmitParent } from '../data/majors'
import RankTag from '../browse/RankTag'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Palette, AlertTriangle, Calculator, ChevronDown, MapPin } from 'lucide-react'
import { regionLabels, schoolRegion } from '../browse/region'
import { US_STATES } from '../data/usStates'
import { navigate } from '../lib/router'
import type { School } from '../lib/types'
import { satBandMid } from '../lib/score'
import SchoolLogo from '../browse/SchoolLogo'
import { t, getLang } from '../i18n'
import { DomAidLine } from '../browse/DomAidDeadline'
import AidBlock from '../browse/AidBlock'
import { loadAppRecords, type Course } from '../app/appData'
import { loadSchoolPolicy, gpaShort, policyGpa, type SchoolPolicy } from '../lib/schoolPolicy'

const MiniUsMap = lazy(() => import('../browse/MiniUsMap'))

interface SchoolCardsProps {
  schools: School[]
  satBand: string | null // 프로필 SAT 밴드 (응시한 경우만)
  majorPrimary: string | null
  aidStatus?: 'intl' | 'domestic' | null // 재정지원 한 줄 표시용 (지원 신분)
  twoColumn?: boolean // 데스크톱(md+)에서 카드 2열 그리드
  mine?: { gpa: number | null; sat: number | null; loaded: boolean } | null // 내 원서에 적어 둔 UW GPA·SAT (주면 카드에 내 자리를 표시)
  myState?: string | null // 내가 사는 주 (시민권·영주권자)
  policyFor?: string | null // 주면(사용자 id) 카드마다 '이 학교가 GPA 보는 법'과 그 방식으로 계산한 내 GPA를 한 줄로 보여 줌 (목표 학교 화면)
}

// 목표 학교 카드 (모바일 우선이라 테이블 대신 카드 목록)
// '이 학교가 보는 것' — 폰에서는 카드의 '자세히 보기'를 눌러야 보임 (카드가 길어지지 않게)
function ValueNote({ text, open }: { text: string; open: boolean }) {
  return (
    <p data-value-note className={`phone-detail mt-2 text-xs leading-relaxed text-gray-500 ${open ? 'is-open' : ''}`}>
      <span className="font-medium text-gray-600">{t('이 학교가 보는 것:', 'What this school looks for:')}</span>{' '}
      {text}
    </p>
  )
}

export default function SchoolCards({ schools, satBand, majorPrimary, aidStatus = null, twoColumn = false, mine = null, myState = null, policyFor = null }: SchoolCardsProps) {
  const mySat = mine?.sat ?? (satBand ? (satBandMid[satBand] ?? null) : null)
  const myGpa = mine?.gpa ?? null
  // GPA 눈금은 모든 카드가 같게 — 카드끼리 점의 자리를 그대로 견줄 수 있게 (4.0 만점으로 발표한 학교만)
  const gpa4 = (s: School) => (s.avg_gpa != null && s.avg_gpa_scale === '4.0 scale' ? s.avg_gpa : null)
  // 학교마다 다른 GPA 계산 방식 (공식 페이지에 적힌 것만) + 학업 탭에 적은 과목
  const [policy, setPolicy] = useState<Map<number, SchoolPolicy> | null>(null)
  const [courses, setCourses] = useState<Course[] | null>(null)
  // 폰: 카드는 핵심(이름·GPA·SAT·칩)만 보이고, '자세히 보기'를 누른 카드만 나머지를 펼침. 넓은 화면·인쇄는 늘 전부
  const [openIds, setOpenIds] = useState<Set<number>>(new Set())
  const toggle = (id: number) => setOpenIds((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n })
  useEffect(() => {
    if (!policyFor) return
    let off = false
    void loadSchoolPolicy().then((m) => { if (!off) setPolicy(m) })
    loadAppRecords(policyFor).then((r) => { if (!off) setCourses(r.courses) }).catch(() => { /* 과목을 못 불러오면 계산 값만 빠짐 */ })
    return () => { off = true }
  }, [policyFor])
  const rule = (s: School) => {
    const g = policy?.get(s.id)?.gpa
    const short = gpaShort(g)
    if (!g || short.tone === 'none') return null
    const r = courses ? policyGpa(courses, g) : null
    const bonus = !!r && r.weighted != null && g.weighting !== 'unweighted' // AP·IB 가산점이 들어간 값인지
    // plain = 같은 방식(보는 학년·과목·+/− 규칙)에서 가산점만 뺀 값 — 가산점 없는 학교 평균과 견줄 때 씀
    return { label: short.label, mine: r ? (bonus ? r.weighted : r.unweighted) : null, plain: r ? r.unweighted : null, bonus, range: g.admit_range ?? null }
  }
  const anyRuleGpa = policy != null && schools.some((s) => rule(s)?.mine != null)
  // GPA 눈금은 모든 카드가 같게. 학교 방식으로 계산한 내 GPA가 4.0을 넘으면(AP·IB 가산) 오른쪽 끝을 4.5·5.0으로 넓힘
  // 눈금에 들어가는 값: 학교 방식 내 GPA(가산점 포함·제외), UC처럼 학교가 같은 방식으로 발표한 합격자 범위
  const scaleVals = schools.flatMap((s) => {
    const r = rule(s)
    if (!r) return []
    if (r.range) return [r.range.low, r.range.high, ...(r.mine != null ? [r.mine] : [])]
    return gpa4(s) != null ? [r.mine, r.plain].filter((v): v is number => v != null) : []
  })
  const anyBonus = schools.some((s) => { const r = rule(s); return !!r && !r.range && gpa4(s) != null && r.mine != null && r.bonus })
  const anyRange = schools.some((s) => !!rule(s)?.range)
  const gLo = Math.min(3, Math.floor((Math.min(4, ...schools.map((s) => gpa4(s) ?? 4), myGpa ?? 4, ...scaleVals) - 0.05) * 2) / 2)
  const gHi = Math.max(4, Math.ceil(Math.max(4, ...scaleVals) * 2 - 1e-9) / 2)
  const gx = (v: number) => Math.max(0, Math.min(100, ((v - gLo) / (gHi - gLo)) * 100))
  const anyGpa = schools.some((s) => gpa4(s) != null && !rule(s)?.range)

  return (
    <>
    {mine && (anyGpa || anyRange || mySat != null) && (
      <p data-card-legend className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-gray-500">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-white bg-blue-600 shadow" />{anyRuleGpa ? t('나 (계산 방식을 밝힌 학교는 그 방식으로)', 'Me (by the school’s method where published)') : t('나', 'Me')}</span>
        {anyGpa && <span className="inline-flex items-center gap-1.5"><span className="h-3 w-1.5 rounded-full bg-blue-300" />{t('학교 신입생 평균 GPA', 'School’s average GPA')}</span>}
        {anyBonus && <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-[3px] border-blue-600 bg-white" />{t('그 학교 방식 + AP·IB 가산점', 'This school’s way + AP/IB bonus')}</span>}
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-4 rounded-full bg-blue-200" />{anyRange ? t('합격자 가운데 50% (SAT, UC는 GPA도)', 'Middle 50% (SAT; GPA too for UC)') : t('합격자 가운데 50%의 SAT', 'Middle 50% SAT')}</span>
        {anyRuleGpa && <span data-card-rule-note className="hidden basis-full md:block">{t('“이 학교의 GPA 계산” 옆 내 GPA는 학업 탭에 적은 과목으로 계산한 참고 값이에요. 실제로는 학교가 성적표를 보고 다시 계산해요.', 'The GPA next to “How this school reads GPA” is an estimate from the courses in your Education tab. The school recalculates from your transcript.')}</span>}
      </p>
    )}
    <div className={twoColumn ? "flex flex-col gap-3 md:grid md:grid-cols-2 md:items-start" : "flex flex-col gap-3"}>
      {schools.map((s) => {
        const g4 = gpa4(s)
        const pr = rule(s)
        const open = openIds.has(s.id)
        const det = `phone-detail ${open ? 'is-open' : ''}`
        // '평균 이상/아래'는 그 학교 방식으로 계산한 내 GPA로 견줌 (방식이 공개된 학교만, 아니면 UW). 가산점을 주는 학교는 가산점을 뺀 값으로 — 학교 평균이 가산점 없는 숫자라서
        const ar = pr?.range ?? null // UC: 같은 방식으로 발표한 합격자 범위가 있으면 가산점 포함 값을 그 범위와 견줌
        const byRule = pr?.plain != null
        const cmp = byRule ? pr!.plain! : myGpa
        const stName = s.state ? US_STATES.find(([c]) => c === s.state)?.[1] ?? s.state : null
        const reg = schoolRegion(s)
        const place = [s.city, stName].filter(Boolean).join(', ')
        const hasRange = s.sat_mid50_low !== null && s.sat_mid50_high !== null && s.sat_mid50_high > s.sat_mid50_low
        const markerPct =
          mySat !== null && hasRange
            ? Math.max(-0.5, Math.min(1.5, (mySat - s.sat_mid50_low!) / (s.sat_mid50_high! - s.sat_mid50_low!))) // 범위 밖이면 띠 바깥에 찍음
            : null
        const directAdmitWarning =
          majorPrimary !== null && s.direct_admit_majors.includes(directAdmitParent(majorPrimary) as string)

        return (
          <div
            key={s.id}
            id={`school-${s.id}`} // F1: 상세 페이지 CTA에서 /#school-{id}로 이동해 옴
            className="scroll-mt-4 rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-3">
                <SchoolLogo schoolId={s.id} name={s.name} size={36} />
                <span className="min-w-0">
                  <p className="font-semibold text-gray-900">{s.name}{s.kind === 'art' && <span className="ml-1.5 rounded-full bg-pink-100 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-pink-700"><Palette size={10} strokeWidth={2} className="mr-0.5 inline -mt-0.5" />{t('미술·디자인', 'Art & design')}</span>}</p>
                  {getLang() === 'ko' && <p className="text-sm text-gray-500">{s.name_ko}</p>}
                </span>
              </span>
              <RankTag s={s} className="shrink-0 text-[11px]" />
            </div>

            {(place || reg) && (
              <div data-card-location className={`${det} mt-2.5 flex items-center gap-2.5`}>
                <Suspense fallback={<span className="h-10 w-16 shrink-0" />}><MiniUsMap schoolId={s.id} label={t(`${place || s.name} 위치`, `Location of ${s.name}`)} className="h-10 w-16 shrink-0" /></Suspense>
                <p className="min-w-0 text-xs leading-snug text-gray-500">
                  <MapPin size={12} strokeWidth={2} className="-mt-0.5 mr-0.5 inline text-gray-400" />
                  {place && <span className="font-semibold text-gray-800">{place}</span>}
                  {reg && <span>{place ? ' · ' : ''}{regionLabels[reg]}</span>}
                  {s.ugds != null && <span> · {t(`학부생 ${s.ugds.toLocaleString('en-US')}명`, `${s.ugds.toLocaleString('en-US')} undergrads`)}</span>}
                  {myState != null && s.state === myState && <span className="ml-1 whitespace-nowrap rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-800">{t('내 주', 'My state')}</span>}
                </p>
              </div>
            )}

            {ar ? (
              <div data-card-gpa data-card-gpa-admit className="mt-2.5">
                <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-gray-500">
                  <span>{t('합격자 가운데 50%의 GPA', 'Admitted middle 50% GPA')} <span className="font-semibold text-gray-800">{ar.low.toFixed(2)}–{ar.high.toFixed(2)}</span><span className="text-gray-400"> · {t(ar.term_ko, ar.term_en)}</span></span>
                  {pr?.mine != null && (<>
                    <span className="text-gray-300">|</span>
                    <span>{t('이 학교 방식 내 GPA', 'My GPA, this school’s way')} <span className="font-semibold text-gray-800">{pr.mine.toFixed(2)}</span></span>
                    <span data-card-gpa-pos data-basis="admit" className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold ${pr.mine >= ar.low ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{pr.mine < ar.low ? t('범위 아래', 'Below range') : pr.mine > ar.high ? t('범위 위', 'Above range') : t('범위 안', 'In range')}</span>
                  </>)}
                </p>
                <div className="mt-1">
                  <div className="relative mx-2 h-4">
                    <div className="absolute -inset-x-2 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gray-100" />
                    <div data-card-gpa-band className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-blue-200" style={{ left: `${gx(ar.low)}%`, width: `${gx(ar.high) - gx(ar.low)}%` }} title={t(`합격자 가운데 50% ${ar.low.toFixed(2)}–${ar.high.toFixed(2)}`, `Admitted middle 50% ${ar.low.toFixed(2)}–${ar.high.toFixed(2)}`)} />
                    {pr?.mine != null && <div data-card-gpa-me className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-blue-600 shadow" style={{ left: `${gx(pr.mine)}%` }} title={t(`이 학교 방식으로 계산한 내 GPA ${pr.mine.toFixed(2)}`, `My GPA, this school’s way ${pr.mine.toFixed(2)}`)} />}
                  </div>
                  <div className="relative mx-2 flex justify-between text-[10.5px] tabular-nums text-gray-400">
                    <span className="-ml-2">GPA {gLo.toFixed(1)}</span>
                    {gHi > 4 && <span className="absolute -translate-x-1/2" style={{ left: `${gx(4)}%` }}>4.0</span>}
                    <span className="-mr-2">{gHi.toFixed(1)}</span>
                  </div>
                </div>
                <p data-card-gpa-admit-note className={`${det} mt-0.5 text-[11px] leading-snug text-gray-400`}>
                  {t('UC가 합격자 GPA를 내는 방식(10–11학년 A-G 과목, AP·IB 가산점 포함)과 같은 방식으로 견줬어요. 합격 가능성을 뜻하지는 않아요.', 'Compared the way UC reports admit GPA (grades 10–11, A-G courses, AP/IB bonus included). This is not a prediction of admission.')}{' '}
                  <a href={ar.source_url} target="_blank" rel="noreferrer" className="no-print whitespace-nowrap underline">{t('UC 공식 자료', 'UC official data')}</a>
                </p>
                {mine?.loaded && pr?.mine == null && (
                  <button onClick={() => navigate('/app/education')} className="mt-0.5 text-xs text-blue-600 underline">{t('내 원서에 과목 성적을 적으면 내 자리가 표시돼요 →', 'Add your grades in My App to see where you sit →')}</button>
                )}
              </div>
            ) : s.avg_gpa != null && (
              <div data-card-gpa className="mt-2.5">
                <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-gray-500">
                  <span>{t('신입생 평균 GPA', 'Avg. GPA')} <span className="font-semibold text-gray-800">{g4 != null ? g4.toFixed(2) : s.avg_gpa}{s.avg_gpa_scale === '100 scale' ? '/100' : ''}</span>
                  {s.avg_gpa_scale === 'weighted' && <span className="text-gray-400"> (weighted)</span>}
                  {s.avg_gpa_year && <span className="text-gray-400"> · {s.avg_gpa_year}</span>}</span>
                  {g4 != null && cmp != null && (<>
                    <span className="text-gray-300">|</span>
                    <span>{byRule ? t('이 학교 방식 내 GPA', 'My GPA, this school’s way') : t('내 UW GPA', 'My UW GPA')} <span className="font-semibold text-gray-800">{cmp.toFixed(2)}</span>{byRule && pr?.bonus && <span className="text-gray-400"> {t('(가산점 빼고)', '(before bonus)')}</span>}</span>
                    <span data-card-gpa-pos data-basis={byRule ? 'rule' : 'uw'} className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold ${cmp >= g4 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{cmp >= g4 ? t('평균 이상', 'At or above avg.') : t('평균 아래', 'Below avg.')}</span>
                  </>)}
                </p>
                {g4 != null && (
                  <div className="mt-1">
                    <div className="relative mx-2 h-4">
                      <div className="absolute -inset-x-2 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gray-100" />
                      <div className="absolute top-1/2 h-3.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-300" style={{ left: `${gx(g4)}%` }} title={t(`학교 평균 ${g4.toFixed(2)}`, `School average ${g4.toFixed(2)}`)} />
                      {gHi > 4 && <div className="absolute top-1/2 h-3 w-px -translate-y-1/2 bg-gray-300" style={{ left: `${gx(4)}%` }} />}
                      {pr?.mine != null && pr.bonus && <div data-card-gpa-rule-dot className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-blue-600 bg-white shadow" style={{ left: `${gx(pr.mine)}%` }} title={t(`이 학교 방식으로 계산한 내 GPA ${pr.mine.toFixed(2)}`, `My GPA, this school’s way ${pr.mine.toFixed(2)}`)} />}
                      {cmp != null && <div data-card-gpa-me className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-blue-600 shadow" style={{ left: `${gx(cmp)}%` }} title={byRule ? t(`이 학교 방식으로 계산한 내 GPA ${cmp.toFixed(2)}${pr?.bonus ? ' (가산점 빼고)' : ''}`, `My GPA, this school’s way ${cmp.toFixed(2)}${pr?.bonus ? ' (before bonus)' : ''}`) : t(`내 UW GPA ${cmp.toFixed(2)}`, `My UW GPA ${cmp.toFixed(2)}`)} />}
                    </div>
                    <div className="relative mx-2 flex justify-between text-[10.5px] tabular-nums text-gray-400">
                      <span className="-ml-2">GPA {gLo.toFixed(1)}</span>
                      {gHi > 4 && <span className="absolute -translate-x-1/2" style={{ left: `${gx(4)}%` }}>4.0</span>}
                      <span className="-mr-2">{gHi.toFixed(1)}</span>
                    </div>
                  </div>
                )}
                {g4 != null && pr?.mine != null && pr.bonus && <p data-card-gpa-bonus-note className={`${det} mt-0.5 text-[11px] leading-snug text-gray-400`}>{t(`○ 는 AP·IB 가산점이 들어간 값이에요. 학교 평균은 가산점이 없는 숫자라, 평균과 견줄 때는 가산점을 뺀 값(${pr.plain!.toFixed(2)})을 썼어요.`, `○ includes AP/IB bonus points. The school average has none, so the comparison uses ${pr.plain!.toFixed(2)} (before bonus).`)}</p>}
                {s.avg_gpa_scale === 'weighted' && mine && <p className="mt-0.5 text-[11px] text-gray-400">{t('가중치를 넣은 평균이라 내 UW GPA와 바로 견줄 수 없어요.', 'This is a weighted average, so it can’t be compared with your UW GPA.')}</p>}
                {g4 != null && mine?.loaded && myGpa == null && (
                  <button onClick={() => navigate('/app/education')} className="mt-0.5 text-xs text-blue-600 underline">{t('내 원서에 과목 성적을 적으면 내 자리가 표시돼요 →', 'Add your grades in My App to see where you sit →')}</button>
                )}
              </div>
            )}
            {pr && (
              <p data-card-gpa-rule className={`${det} mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs leading-snug text-gray-600`}>
                <Calculator size={13} strokeWidth={2} className="shrink-0 text-gray-500" />
                <span className="shrink-0 font-medium text-gray-500">{t('이 학교의 GPA 계산', 'How this school reads GPA')}</span>
                <span className="min-w-0 font-semibold text-gray-800">{pr.label}</span>
                {pr.mine != null && (
                  <span data-card-gpa-rule-mine className="ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-blue-50 px-2 py-0.5 font-bold tabular-nums text-blue-900">
                    <span className={pr.bonus && !pr.range ? 'h-3 w-3 rounded-full border-[3px] border-blue-600 bg-white' : 'h-3 w-3 rounded-full bg-blue-600'} />{t('이 방식 내 GPA ', 'Mine, this way ')}{pr.mine.toFixed(2)}
                  </span>
                )}
              </p>
            )}
            {s.test_policy === 'test-free' ? (
              <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-900">
                {t('이 학교는 SAT/ACT를 심사에 반영하지 않아요 (test-free)', 'This school does not consider SAT/ACT (test-free)')}
              </p>
            ) : (
              hasRange && (
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>SAT {s.sat_mid50_low}</span>
                    <span>{t('중간 50%', 'Middle 50%')}</span>
                    <span>{s.sat_mid50_high}</span>
                  </div>
                  <div className="relative mt-1 h-2 rounded-full bg-gray-100">
                    <div className="absolute inset-y-0 left-[25%] right-[25%] rounded-full bg-blue-200" />
                    {markerPct !== null && (
                      <div
                        className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-blue-600 shadow"
                        style={{ left: `${Math.round(25 + markerPct * 50)}%` }}
                        title={t('내 SAT 위치', 'My SAT position')}
                      />
                    )}
                  </div>
                  {markerPct === null && (
                    <p className="mt-1 text-xs text-gray-400">{t('SAT 응시 후 내 위치가 표시돼요', 'Your position appears once you take the SAT')}</p>
                  )}
                </div>
              )
            )}

            <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
              {s.test_policy === 'test-required' && (
                <span className="rounded-full bg-red-50 px-2 py-1 text-red-700">{t('SAT/ACT 필수', 'SAT/ACT required')}</span>
              )}
              {s.test_policy === 'test-optional' && (
                <span className="rounded-full bg-gray-100 px-2 py-1 text-gray-600">Test-optional</span>
              )}
              {aidStatus === 'domestic' && s.overall_accept_rate != null ? (
                <span className="rounded-full bg-gray-100 px-2 py-1 text-gray-600">
                  {t('합격률', 'Acceptance rate')} {s.overall_accept_rate}%
                </span>
              ) : s.intl_accept_rate !== null ? (
                <span className="rounded-full bg-gray-100 px-2 py-1 text-gray-600">
                  {t('국제학생 합격률', 'Intl. acceptance rate')} {s.intl_accept_rate}%
                </span>
              ) : s.overall_accept_rate != null && (
                <span className="rounded-full bg-gray-100 px-2 py-1 text-gray-600">
                  {t('합격률', 'Acceptance rate')} {s.overall_accept_rate}%
                </span>
              )}
              {aidStatus !== 'domestic' && s.need_blind_intl !== null && (
                <span
                  className={`rounded-full px-2 py-1 ${s.need_blind_intl ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}
                >
                  {s.need_blind_intl ? t('Need-blind (국제학생)', 'Need-blind (intl.)') : t('Need-aware (국제학생)', 'Need-aware (intl.)')}
                </span>
              )}
              {directAdmitWarning && !open && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-amber-900 md:hidden print:hidden"><AlertTriangle size={12} strokeWidth={2} />{t('내 전공은 직접 지원', 'Direct admit for my major')}</span>
              )}
              {s.demonstrated_interest && (
                <span className="rounded-full bg-purple-100 px-2 py-1 text-purple-700">
                  {t('관심 표현(Demonstrated Interest) 반영', 'Considers demonstrated interest')}
                </span>
              )}
            </div>

            {directAdmitWarning && (
              <p className={`${det} mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900`}>
                <AlertTriangle size={13} strokeWidth={2} className="mr-1 inline -mt-0.5" />{t('이 학교는 내 전공을', 'This school admits your major by')}{' '}
                <strong>{t('입학 시 직접 지원(direct admit)', 'direct admit')}</strong>
                {t('으로 뽑아요. 전공별 경쟁률이 따로 있으니 전략이 필요해요.', ' — each major has its own competition, so plan strategically.')}
              </p>
            )}

            {aidStatus !== null && <div className={`${det} mt-2`}><AidBlock school={s} status={aidStatus} compact /></div>}
            {aidStatus === 'domestic' && <div className={`${det} mt-1 empty:hidden`}><DomAidLine schoolId={s.id} /></div>}
            {s.what_they_value && s.what_they_value !== 'PLACEHOLDER' && (
              <ValueNote text={s.what_they_value} open={open} />
            )}
            <button data-card-more onClick={() => toggle(s.id)} aria-expanded={open} className="no-print mt-2.5 flex w-full items-center justify-center gap-1 rounded-xl bg-gray-50 py-2.5 text-[13px] font-semibold text-gray-700 active:bg-gray-100 md:hidden">
              {open ? t('접기', 'Show less') : t('자세히 보기', 'More details')}<ChevronDown size={15} strokeWidth={2.2} className={open ? 'rotate-180' : ''} />
            </button>
          </div>
        )
      })}
    </div>
    {mine && (anyGpa || mySat != null) && <p className="mt-2 text-[11px] leading-relaxed text-gray-400">{t('점과 막대는 숫자의 자리만 보여 줘요 — 합격 가능성이 아니에요. GPA는 학교마다 계산 방식이 달라서 참고용이에요. 출처: 각 대학 Common Data Set·입학처, 위치는 미국 교육부 College Scorecard.', 'Dots and bars only show where the numbers sit — not your chances. GPA methods differ by school, so treat it as a rough guide. Sources: each college’s Common Data Set or admissions office; locations from the U.S. Dept. of Education College Scorecard.')}</p>}
    </>
  )
}
