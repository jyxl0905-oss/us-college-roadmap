import { PageSkeleton } from '../ui/Skeleton'
import { intlStatsFor, intlAidShare } from '../lib/intlStats'
import { domStatsFor, funnelRate, shareOfAll } from '../lib/domStats'
import { useViewAs } from '../lib/viewAs'
import ViewAsToggle from './ViewAsToggle'
import { useEffect, useState } from 'react'
import type { School } from '../lib/types'
import { loadSchools } from '../lib/schoolsCache'
import { navigate, slugify, goBack } from '../lib/router'
import { satBandMid } from '../lib/score'
import { majorLabel, directAdmitParent } from '../data/majors'
import type { ProfileRow } from '../lib/profile'
import { setPrefillSchoolIds } from './prefill'
import SchoolLogo from './SchoolLogo'
import { rankBadge } from './rankGroups'
import RankTag from './RankTag'
import { t, getLang } from '../i18n'
import { timingLabel } from '../lib/academics'
import { AlertTriangle } from 'lucide-react'
import { loadC7, LEVEL_STYLE, levelLabel, type C7Row } from '../lib/c7'
import CompareCharts, { COMPARE_COLORS } from './CompareCharts'


// URL ?ids=3,1,5 → 비교할 학교 id (최대 6 — 그래프로 한눈에 볼 수 있는 수)
export function compareIdsFromUrl(): number[] {
  const raw = new URLSearchParams(window.location.search).get('ids') ?? ''
  return [...new Set(raw.split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 6)
}

interface ComparePageProps {
  profile: ProfileRow | null
  userId?: string | null
}

// F2: 학교 비교 테이블 — 열=학교, 항목명 열은 가로 스크롤 시 고정
export default function ComparePage({ profile, userId = null }: ComparePageProps) {
  const [showTable, setShowTable] = useState(false)
  const [schools, setSchools] = useState<School[] | null>(null)
  const [viewAs, setViewAs] = useViewAs(profile) // 국제학생용 / 시민권·영주권자용 보기
  const [c7, setC7] = useState<Map<number, C7Row> | null>(null)
  const ids = compareIdsFromUrl()
  useEffect(() => { void loadC7().then(setC7) }, [])

  useEffect(() => {
    loadSchools().then((list) =>
      setSchools(ids.map((id) => list.find((s) => s.id === id)).filter(Boolean) as School[]),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(',')])

  const mySat =
    profile && profile.sat_status === 'taken' && profile.sat_band ? satBandMid[profile.sat_band] : null
  const myMajor =
    profile?.major_primary && profile.major_primary !== 'undecided' ? profile.major_primary : null

  if (schools === null) return <PageSkeleton />
  if (schools.length < 2)
    return (
      <div className="mx-auto max-w-md px-5 py-16 text-center">
        <p className="text-gray-500">{t('비교하려면 학교를 2개 이상 골라야 해요.', 'Pick at least 2 schools to compare.')}</p>
        <button onClick={() => navigate('/schools')} className="mt-4 text-blue-600 underline">
          {t('둘러보기에서 고르기', 'Pick from browse')}
        </button>
      </div>
    )

  // SAT mid-50 셀: 범위 + (로그인·응시 시) 내 위치 마커
  const satCell = (s: School) => {
    if (s.test_policy === 'test-free') return <span className="text-gray-500">{t('시험 미반영', 'Test-free')}</span>
    if (s.sat_mid50_low === null || s.sat_mid50_high === null)
      return <span className="text-gray-400">{t('미공개', 'Not disclosed')}</span>
    const span = s.sat_mid50_high - s.sat_mid50_low
    const pct =
      mySat !== null
        ? span > 0
          ? Math.max(0, Math.min(1, (mySat - s.sat_mid50_low) / span))
          : mySat >= s.sat_mid50_high ? 1 : 0
        : null
    return (
      <div>
        <span className="font-medium">{s.sat_mid50_low}–{s.sat_mid50_high}</span>
        {pct !== null && (
          <div className="relative mt-1.5 h-1.5 w-24 rounded-full bg-gray-100">
            <div className="absolute inset-y-0 left-[25%] right-[25%] rounded-full bg-blue-200" />
            <div
              className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-blue-600 shadow"
              style={{ left: `${Math.round(25 + pct * 50)}%` }}
              title={t('내 SAT 위치', 'My SAT position')}
            />
          </div>
        )}
      </div>
    )
  }

  const boolCell = (v: boolean | null, yes: string, no: string) =>
    v === null ? <span className="text-gray-400">{t('미공개', 'Not disclosed')}</span> : v ? yes : no

  const rows: { label: string; render: (s: School) => React.ReactNode }[] = [
    { label: t('US News 순위', 'US News rank'), render: (s) => (s.kind === 'art' ? rankBadge(s) : <RankTag s={s} className="text-xs" />) },
    { label: t('SAT 중간 50%', 'SAT middle 50%'), render: satCell },
    ...(viewAs === 'intl'
      ? [
    {
      label: t('합격률 (국제학생)', 'Accept rate (intl.)'),
      // 국제학생 합격률이 없으면 공식 전체 합격률을 표시
      render: (s: School) =>
        s.intl_accept_rate != null
          ? `${s.intl_accept_rate}%`
          : s.overall_accept_rate != null
            ? <>{s.overall_accept_rate}% <span className="text-gray-400">{t('(전체)', '(overall)')}</span></>
            : <span className="text-gray-400">{t('미공개', 'Not disclosed')}</span>,
    },
    { label: t('Need-blind (국제)', 'Need-blind (intl.)'), render: (s: School) => boolCell(s.need_blind_intl, t('예', 'Yes'), t('아니오 (need-aware)', 'No (need-aware)')) },
        ]
      : [
          {
            label: t('합격률 (전체)', 'Accept rate (overall)'),
            render: (s: School) =>
              s.overall_accept_rate != null ? `${s.overall_accept_rate}%` : <span className="text-gray-400">{t('미공개', 'Not disclosed')}</span>,
          },
        ]),
    {
      label: t('시험 정책', 'Test policy'),
      render: (s) =>
        s.test_policy === 'test-required'
          ? t('SAT/ACT 필수', 'SAT/ACT required')
          : s.test_policy === 'test-optional'
            ? 'Test-optional'
            : s.test_policy === 'test-free'
              ? t('시험 미반영', 'Test-free')
              : <span className="text-gray-400">{t('미공개', 'Not disclosed')}</span>,
    },
    {
      // CDS C7 공시 비중 — 제출 정책과 별개
      label: t('시험 점수 비중 (공시)', 'Test score weight (CDS)'),
      render: (s) => {
        const r = c7?.get(s.id)
        if (s.test_policy === 'test-free') return <span className="text-gray-500">{t('시험 미반영', 'Test-free')}</span>
        const lv = r?.levels.standardized_tests
        return r && lv ? (
          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${LEVEL_STYLE[lv].chip}`}>{levelLabel(lv)}<span className="ml-1 font-normal opacity-70">{r.year}</span></span>
        ) : <span className="text-gray-400">{t('미공개', 'Not disclosed')}</span>
      },
    },
    { label: t('관심 표현 반영', 'Demonstrated interest'), render: (s) => boolCell(s.demonstrated_interest, t('반영함', 'Considered'), t('반영 안 함', 'Not considered')) },
    ...(myMajor
      ? [
          {
            label: t(`${majorLabel(myMajor)} 직접 선발`, `Direct admit: ${majorLabel(myMajor)}`),
            render: (s: School) =>
              s.direct_admit_majors.includes(directAdmitParent(myMajor) as string) ? (
                <span className="inline-flex items-center gap-1 text-amber-700"><AlertTriangle size={14} strokeWidth={2} />{t('직접 선발', 'Direct admit')}</span>
              ) : (
                t('아니오', 'No')
              ),
          },
        ]
      : []),
    ...(viewAs === 'intl'
      ? [
    {
      // 국제학생 신입생 지원 → 합격 인원 (CDS C1, 학교가 공개한 경우만)
      label: t('국제학생 지원 → 합격', 'Intl. applied → admitted'),
      render: (s: School) => {
        const st = intlStatsFor(s.id)
        return st?.app != null && st.adm != null
          ? <span className="text-xs">{st.app.toLocaleString()} → {st.adm.toLocaleString()}{t('명', '')} <span className="text-gray-400">({st.y})</span></span>
          : <span className="text-gray-400">{t('미공개', 'Not disclosed')}</span>
      },
    },
    {
      // 학부 국제학생 중 학교 재정지원·장학금을 받은 비율 (CDS H6 ÷ B2, 대략)
      label: t('재정지원 받은 국제학생 비율', 'Intl. students aided'),
      render: (s: School) => {
        const sh = intlAidShare(s, intlStatsFor(s.id))
        return sh
          ? <span className="text-xs"><strong>{t('약 ', '~')}{sh.pct < 10 ? sh.pct.toFixed(1) : Math.round(sh.pct)}%</strong> <span className="text-gray-400">({sh.total.toLocaleString()}{t('명 중 ', ' → ')}{sh.aided.toLocaleString()}{t('명', '')})</span></span>
          : <span className="text-gray-400">{t('미확인', 'Not verified')}</span>
      },
    },
    {
      // 재정지원: 국제학생 CDS H6 평균 (데이터 있으면)
      label: t('국제학생 평균 지원', 'Avg. intl aid'),
      render: (s: School) =>
        s.intl_aid_count != null && s.intl_aid_count > 0 && s.intl_aid_avg != null ? (
          <span className="text-xs">
            ${s.intl_aid_avg.toLocaleString('en-US')} <span className="text-gray-400">({s.intl_aid_count.toLocaleString()}{t('명', '')}{s.intl_aid_year ? ` · ${s.intl_aid_year}` : ''})</span>
          </span>
        ) : s.intl_aid_count === 0 ? (
          <span className="text-xs text-gray-400">{t('기록 없음', 'None reported')}</span>
        ) : (
          <span className="text-gray-400">{t('미확인', 'Not verified')}</span>
        ),
    },
        ]
      : [
          {
            // 주 거주자 / 다른 주 신입생 합격률 (CDS C1, 학교가 공개한 경우만)
            label: t('합격률: 이 주 학생 / 다른 주', 'Admit rate: in-state / out-of-state'),
            render: (s: School) => {
              const st = domStatsFor(s.id); const a = funnelRate(st?.in); const b = funnelRate(st?.out)
              const f = (v: number) => (v < 10 ? v.toFixed(1) : String(Math.round(v)))
              return st && a !== null && b !== null
                ? <span className="text-xs"><strong>{f(a)}%</strong> / <strong>{f(b)}%</strong> <span className="text-gray-400">({st.y})</span></span>
                : <span className="text-gray-400">{t('미공개', 'Not disclosed')}</span>
            },
          },
          {
            // 풀타임 학부생 중 need 기반 장학금·그랜트를 받은 비율 (CDS H2, 국제학생 포함 전체 기준)
            label: t('가정 형편 기준 장학금 받은 학생', 'Need-based grant recipients'),
            render: (s: School) => {
              const st = domStatsFor(s.id); const sh = shareOfAll(st, st?.e)
              return st?.e != null
                ? <span className="text-xs">{sh !== null ? <strong>{t('약 ', '~')}{Math.round(sh)}%</strong> : <strong>{st.e.toLocaleString()}{t('명', '')}</strong>}{st.k != null && <> · {t('평균 ', 'avg ')}${st.k.toLocaleString('en-US')}</>} <span className="text-gray-400">({st.y})</span></span>
                : <span className="text-gray-400">{t('미확인', 'Not verified')}</span>
            },
          },
          {
            // 재정 필요가 없는 학생 중 학교 성적 장학금을 받은 비율 (CDS H2A)
            label: t('성적 장학금 받은 학생', 'Merit scholarship recipients'),
            render: (s: School) => {
              const st = domStatsFor(s.id); const sh = shareOfAll(st, st?.n)
              return st?.n != null
                ? st.n === 0
                  ? <span className="text-xs text-gray-400">{t('0명', 'None')}</span>
                  : <span className="text-xs">{sh !== null ? <strong>{t('약 ', '~')}{sh < 10 ? sh.toFixed(1) : Math.round(sh)}%</strong> : <strong>{st.n.toLocaleString()}{t('명', '')}</strong>}{st.o != null && <> · {t('평균 ', 'avg ')}${st.o.toLocaleString('en-US')}</>}</span>
                : <span className="text-gray-400">{t('미확인', 'Not verified')}</span>
            },
          },
        ]),
    {
      // F3 데이터 연동: 마감 유형·시기 요약
      label: t('지원 마감', 'Deadlines'),
      render: (s) => {
        const parts = [
          s.ed_offered && `ED ${timingLabel(s.ed_timing) ?? '?'}`,
          s.rea_offered && `REA ${timingLabel(s.ea_timing) ?? '?'}`,
          s.ea_offered && `EA ${timingLabel(s.ea_timing) ?? '?'}`,
          s.ed2_offered && `ED II ${timingLabel(s.ed2_timing) ?? '?'}`,
          s.rd_timing && `RD ${timingLabel(s.rd_timing)}`,
        ].filter(Boolean)
        return parts.length > 0 ? (
          <span className="block max-w-40 whitespace-normal text-xs leading-relaxed">
            {parts.join(' · ')}
          </span>
        ) : (
          <span className="text-gray-400">{t('미공개', 'Not disclosed')}</span>
        )
      },
    },
    {
      label: t('이 학교가 보는 것', 'What they look for'),
      render: (s) =>
        s.what_they_value && s.what_they_value !== 'PLACEHOLDER' ? (
          <span className="block max-w-52 whitespace-normal text-xs leading-relaxed text-gray-600">
            {s.what_they_value}
          </span>
        ) : (
          <span className="text-gray-400">{t('미공개', 'Not disclosed')}</span>
        ),
    },
  ]

  const guestCta = () => {
    setPrefillSchoolIds(schools.map((s) => s.id))
    navigate('/')
  }

  return (
    <div className="min-h-dvh bg-gray-50">
      <div className="mx-auto max-w-2xl px-5 py-6 pb-28">
        <div className="flex items-center gap-3">
          <button onClick={() => goBack('/schools')} aria-label={t('뒤로', 'Back')} className="rounded-lg p-2 text-gray-500 active:bg-gray-100">
            ←
          </button>
          <h1 className="text-xl font-bold text-gray-900">{t('학교 비교', 'Compare Schools')}</h1>
        </div>

        <div className="mt-4">
          <ViewAsToggle value={viewAs} onChange={setViewAs} />
        </div>

        <div className="mt-3">
          <CompareCharts schools={schools} profile={profile} userId={userId} viewAs={viewAs} />
        </div>

        <button data-table-toggle onClick={() => setShowTable((v) => !v)} aria-expanded={showTable} className="mt-4 flex w-full items-center justify-between rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-left text-sm font-semibold text-gray-900 active:bg-gray-50">
          {t('표로 자세히 비교하기 (시험 정책·마감·재정지원·학교가 보는 것)', 'Detailed table (test policy, deadlines, aid, what they look for)')}
          <span className="text-gray-400">{showTable ? '−' : '+'}</span>
        </button>
        {showTable && (
        <div className="mt-2 overflow-x-auto rounded-xl border-2 border-gray-200 bg-white">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 min-w-24 border-b border-gray-200 bg-gray-50 px-3 py-3 text-left text-xs font-medium text-gray-400">
                  {t('항목', 'Item')}
                </th>
                {schools.map((s, i) => (
                  <th key={s.id} className="min-w-36 border-b border-gray-200 px-3 py-3 text-left align-top" style={{ borderTop: `3px solid ${COMPARE_COLORS[i % COMPARE_COLORS.length]}` }}>
                    <button onClick={() => navigate(`/schools/${slugify(s.name)}`)} className="text-left">
                      <SchoolLogo schoolId={s.id} name={s.name} size={28} />
                      <span className="mt-1 block font-semibold leading-snug text-gray-900">{s.name}</span>
                      {getLang() === 'ko' && <span className="mt-0.5 block text-xs font-normal text-gray-500">{s.name_ko}</span>}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-gray-100 last:border-b-0">
                  <td className="sticky left-0 z-10 bg-gray-50 px-3 py-3 align-top text-xs font-medium text-gray-500">
                    {row.label}
                  </td>
                  {schools.map((s) => (
                    <td key={s.id} className="px-3 py-3 align-top text-gray-900">
                      {row.render(s)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </div>

      {/* 비로그인: 전환 CTA */}
      {!profile && (
        <div className="bottom-nav-offset fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white/95 px-5 py-3 backdrop-blur">
          <button
            onClick={guestCta}
            className="mx-auto block w-full max-w-md rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white active:bg-blue-700"
          >
            {t('가입하고 더 많은 정보 보기', 'Sign up to see more')}
          </button>
        </div>
      )}
    </div>
  )
}
