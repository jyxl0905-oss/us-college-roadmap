import { PageSkeleton } from '../ui/Skeleton'
import { useEffect, useState } from 'react'
import type { School } from '../lib/types'
import { loadSchools } from '../lib/schoolsCache'
import { navigate, slugify, goBack } from '../lib/router'
import { majorLabel } from '../data/majors'
import { saveProfile, type ProfileRow } from '../lib/profile'
import AidBlock from './AidBlock'
import IntlStatsBlock from './IntlStatsBlock'
import EarlyResultBlock from './EarlyResultBlock'
import SchoolCasesLink from '../cases/SchoolCasesLink'
import DomStatsBlock from './DomStatsBlock'
import ViewAsToggle from './ViewAsToggle'
import { useViewAs } from '../lib/viewAs'
import CostBlock from './CostBlock'
import SchoolPrograms from './SchoolPrograms'
import EnglishBlock from './EnglishBlock'
import { musicSchools, MusicSchoolCard } from '../guide/MusicSchoolsPage'
import ApCreditBlock from './ApCreditBlock'
import UsStudentBlock from './UsStudentBlock'
import RequirementsBlock from './RequirementsBlock'
import InterviewBlock from './InterviewBlock'
import PolicyBlock from './PolicyBlock'
import FactorsBlock from './FactorsBlock'
import { setPrefillSchoolIds } from './prefill'
import FitPicker from './FitPicker'
import { schoolWebsite } from './logos'
import SchoolLogo from './SchoolLogo'
import { rankBadge } from './rankGroups'
import RankTag from './RankTag'
import { readCompareIds, writeCompareIds, toggleCompareId } from './compareSet'
import { t, getLang } from '../i18n'
import { timingLabel } from '../lib/academics'
import { Globe, GraduationCap, Palette, Image as ImageIcon, PenLine, AlertTriangle, Award, BookOpen, Landmark, Languages, ListChecks, MessagesSquare, Scale, Trophy, Users, Wallet } from 'lucide-react'
import { PhoneFold } from '../ui/PhoneFold'
import VerifiedBadge from '../ui/VerifiedBadge'


interface SchoolDetailPageProps {
  slug: string
  userId: string | null
  profile: ProfileRow | null
  onProfileChange: (p: ProfileRow) => void
}

// F1: 학교 상세 — 고유 URL 직접 접근 가능
// 전문학교 개설 전공 키 → 표시 이름 (우리 전공 목록에 없는 산업·인테리어 디자인은 직접 표기)
const artProgramLabel = (k: string): string =>
  k === 'industrial_design' ? t('산업 디자인 (Industrial Design)', 'Industrial Design')
    : k === 'interior_design' ? t('인테리어 디자인 (Interior Design)', 'Interior Design')
      : majorLabel(k)

export default function SchoolDetailPage({ slug, userId, profile, onProfileChange }: SchoolDetailPageProps) {
  const [school, setSchool] = useState<School | null | 'loading'>('loading')
  const [togglePending, setTogglePending] = useState(false)
  const [viewAs, setViewAs] = useViewAs(profile) // 국제학생용 / 시민권·영주권자용 보기
  const [compareIds, setCompareIds] = useState<number[]>(readCompareIds) // F2: 상세에서도 비교 담기
  const [fitPrompt, setFitPrompt] = useState(false) // 방금 목표에 추가함 — 티어 선택 유도 (훅은 조기 return보다 위)

  useEffect(() => {
    loadSchools().then((list) => setSchool(list.find((s) => slugify(s.name) === slug) ?? null))
  }, [slug])

  // 검색·공유용 페이지 제목 — 훅은 조기 return보다 위에 있어야 함 (훅 순서 고정)
  useEffect(() => {
    if (school && school !== 'loading') document.title = t(`${school.name} 합격률·SAT·합격 전략 (${school.name_ko}) — 미국 대입 로드맵`, `${school.name} — acceptance rate, SAT & admissions | US College Roadmap`)
    return () => { document.title = t('미국 대입 로드맵 — 미국 대학 입시 무료 관리 툴', 'US College Roadmap — free US college admissions planner') }
  }, [school])

  if (school === 'loading')
    return <PageSkeleton />
  if (!school)
    return (
      <div className="mx-auto max-w-md px-5 py-16 text-center">
        <p className="text-gray-500">{t('학교를 찾을 수 없어요.', 'School not found.')}</p>
        <button onClick={() => navigate('/schools')} className="mt-4 text-blue-600 underline">
          {t('둘러보기로 돌아가기', 'Back to browse')}
        </button>
      </div>
    )

  const s = school
  const isTargeted = profile?.target_school_ids.includes(s.id) ?? false
  const dash = (v: string | number | null | undefined, suffix = '') =>
    v === null || v === undefined ? t('미공개', 'Not disclosed') : `${v}${suffix}`

  // 로그인 사용자: 내 목표에 추가/제거 (학교 선택 모드가 아니면 학교 모드로 전환하며 추가)
  const toggleTarget = async () => {
    if (!profile || !userId || togglePending) return
    setTogglePending(true)
    const base = profile.target_mode === 'schools' ? profile.target_school_ids : []
    const nextIds = isTargeted ? base.filter((id) => id !== s.id) : [...base, s.id]
    const updated: ProfileRow = {
      ...profile,
      target_mode: 'schools',
      target_tier: null,
      target_school_ids: nextIds,
    }
    try {
      await saveProfile(userId, updated)
      onProfileChange(updated)
      setFitPrompt(!isTargeted)
    } catch (e) {
      console.error(e)
      alert(t('저장에 실패했어요. 네트워크를 확인하고 다시 시도해주세요.', 'Could not save. Check your connection and try again.'))
    } finally {
      setTogglePending(false)
    }
  }

  const cta = () => {
    if (profile) {
      // 목표 학교면 목표 학교 페이지의 해당 카드로, 아니면 목표 학교 페이지로 (리포트의 학교 카드는 인쇄 전용이라 화면에 없음)
      navigate(isTargeted ? `/targets#school-${s.id}` : '/targets')
    } else {
      setPrefillSchoolIds([s.id])
      navigate('/')
    }
  }

  // 핵심 숫자 표 · 전공 직접 선발 주의 — 폰에서는 접는 칸들 위에, 넓은 화면에서는 아래에 놓으려고 변수로 둠
  const facts = (
        <div className="mt-5 divide-y divide-gray-100 rounded-xl border-2 border-gray-200 bg-white">
          {[
            [
              t('신입생 평균 GPA', 'Avg. GPA of enrolled students'),
              s.avg_gpa != null
                ? `${s.avg_gpa}${s.avg_gpa_scale === '100 scale' ? '/100' : ''}${s.avg_gpa_scale === 'weighted' ? ' (weighted)' : ''}${s.avg_gpa_year ? ` · ${s.avg_gpa_year}` : ''}`
                : t('미공개', 'Not disclosed'),
            ],
            ...(s.sat_mid50_low == null && s.test_ranges ? [] : [[
              t('SAT 중간 50%', 'SAT middle 50%'),
              s.test_policy === 'test-free'
                ? t('시험 미반영 (test-free)', 'Test-free')
                : s.sat_mid50_low && s.sat_mid50_high
                  ? `${s.sat_mid50_low} – ${s.sat_mid50_high}`
                  : t('미공개', 'Not disclosed'),
            ]]),
            ...(s.test_ranges?.sat_math ? [[t('SAT 수학 25–75%', 'SAT Math 25th–75th'), `${s.test_ranges.sat_math[0]} – ${s.test_ranges.sat_math[1]}`]] : []),
            ...(s.test_ranges?.sat_erw ? [[t('SAT 읽기·쓰기 25–75%', 'SAT Reading & Writing 25th–75th'), `${s.test_ranges.sat_erw[0]} – ${s.test_ranges.sat_erw[1]}`]] : []),
            ...(s.test_ranges?.act ? [[t('ACT 종합 25–75%', 'ACT Composite 25th–75th'), `${s.test_ranges.act[0]} – ${s.test_ranges.act[1]}`]] : []),
            [t('전체 합격률', 'Overall accept rate'), dash(s.overall_accept_rate, '%')],
            // 국제학생 합격률이 공개되지 않은 학교는 행을 숨기고 위의 공식 전체 합격률만 보여줌
            ...(viewAs === 'intl' && s.intl_accept_rate != null ? [[t('국제학생 합격률', 'Intl. student accept rate'), dash(s.intl_accept_rate, '%')]] : []),
            ...(viewAs === 'intl' ? [[
              t('Need-blind (국제학생)', 'Need-blind (intl. students)'),
              s.need_blind_intl === true
                ? t('네 — 재정 상황이 심사에 영향 없음', 'Yes — finances do not affect admission')
                : s.need_blind_intl === false
                  ? t('아니요 (need-aware)', 'No (need-aware)')
                  : t('미공개', 'Not disclosed'),
            ]] : []),
            [
              t('관심 표현(Demonstrated Interest)', 'Demonstrated interest'),
              s.demonstrated_interest === true
                ? t('반영함', 'Considered')
                : s.demonstrated_interest === false
                  ? t('반영 안 함', 'Not considered')
                  : t('미공개', 'Not disclosed'),
            ],
            [
              t('시험 정책', 'Test policy'),
              s.test_policy === 'test-required'
                ? t('SAT/ACT 필수', 'SAT/ACT required')
                : s.test_policy === 'test-optional'
                  ? t('Test-optional (선택 제출)', 'Test-optional')
                  : s.test_policy === 'test-free'
                    ? t('시험 미반영', 'Test-free')
                    : t('미공개', 'Not disclosed'),
            ],
          ].map(([label, value]) => (
            <div key={label} className="flex items-start justify-between gap-4 px-4 py-3">
              <span className="shrink-0 text-sm text-gray-500">{label}</span>
              <span className="text-right text-sm font-medium text-gray-900">{value}</span>
            </div>
          ))}
        </div>
  )
  const directAdmit = s.direct_admit_majors.length > 0 && (
          <div className="mt-4 rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-3">
            <p className="flex items-center gap-1.5 font-medium text-amber-900"><AlertTriangle size={16} strokeWidth={2} /> {t('전공 직접 선발(direct admit) 주의', 'Direct-admit majors — heads up')}</p>
            <p className="mt-1 text-sm text-amber-800">
              {t(
                '이 학교는 다음 계열을 지원 시점에 전공·단과대 단위로 선발해요 — 해당 전공은 경쟁률이 따로 움직이고 입학 후 전과도 어려울 수 있어요:',
                'This school admits the following fields by major/college at application time — these majors have their own competition, and switching in later can be hard:',
              )}
            </p>
            <p className="mt-1.5 text-sm font-medium text-amber-900">
              {s.direct_admit_majors.map((m) => majorLabel(m)).join(', ')}
            </p>
          </div>
        )

  return (
    <div className="min-h-dvh bg-gray-50">
      <div className="mx-auto max-w-md px-5 py-6 pb-32">
        <div className="flex items-center gap-3">
          <button onClick={() => goBack('/schools')} aria-label={t('뒤로', 'Back')} className="rounded-lg p-2 text-gray-500 active:bg-gray-100">
            ←
          </button>
          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
            {s.kind === 'lac' ? <GraduationCap size={13} strokeWidth={2} className="mr-1 inline -mt-0.5" /> : s.kind === 'art' ? <Palette size={13} strokeWidth={2} className="mr-1 inline -mt-0.5" /> : null}{rankBadge(s)}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <SchoolLogo schoolId={s.id} name={s.name} size={52} />
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-gray-900">{s.name}</h1>
            {getLang() === 'ko' && <p className="text-gray-500">{s.name_ko}</p>}
            {s.kind !== 'art' && <RankTag s={s} className="mt-1 text-xs" />}
            {s.deadlines_verified_at && <VerifiedBadge className="mt-1.5" date={s.deadlines_verified_at} sources={t('CDS · 입학처', 'CDS · admissions office')} />}
            {schoolWebsite(s.id) && (
              <a
                href={schoolWebsite(s.id)!}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-sm text-blue-600 underline"
              >
                <Globe size={14} strokeWidth={2} /> {t('공식 사이트', 'Official website')} ↗
              </a>
            )}
          </div>
        </div>

        {/* 핵심 숫자 3개 — 맨 위에 크게 (2026-09 리디자인). 없는 값은 '미공개' */}
        {(() => {
          const early = s.ed_offered ? ['ED', s.ed_timing] : s.rea_offered ? ['REA', s.ea_timing] : s.ea_offered ? ['EA', s.ea_timing] : null
          const deadline = early && early[1] ? { label: t(`${early[0]} 마감`, `${early[0]} deadline`), value: timingLabel(early[1]) } : s.rd_timing ? { label: s.rd_timing.startsWith('롤링') ? t('지원 마감', 'Deadline') : t('RD 마감', 'RD deadline'), value: timingLabel(s.rd_timing) } : null
          const sat = s.test_policy === 'test-free' ? t('미반영', 'Not used') : s.sat_mid50_low && s.sat_mid50_high ? `${s.sat_mid50_low}–${s.sat_mid50_high}` : null
          const math = !sat && s.test_ranges?.sat_math ? `${s.test_ranges.sat_math[0]}–${s.test_ranges.sat_math[1]}` : null
          const kpis: [string, string | null][] = [
            [t('전체 합격률', 'Acceptance rate'), s.overall_accept_rate != null ? `${s.overall_accept_rate}%` : null],
            math ? [t('SAT 수학 중간 50%', 'SAT Math middle 50%'), math] : [t('SAT 중간 50%', 'SAT middle 50%'), sat],
            [deadline?.label ?? t('지원 마감', 'Deadline'), deadline?.value ?? null],
          ]
          return (
            <div className="mt-4 grid grid-cols-3 rounded-2xl border-2 border-gray-200 bg-white py-4">
              {kpis.map(([label, value], i) => (
                <div key={i} className={`px-1 text-center ${i > 0 ? 'border-l border-gray-100' : ''}`}>
                  <p className={`whitespace-nowrap font-extrabold tracking-tight ${value ? 'text-gray-900' : 'text-gray-300'} ${value && value.length > 8 ? 'text-[15px]' : 'text-[19px]'}`}>{value ?? t('미공개', 'N/A')}</p>
                  <p className="mt-0.5 text-[11px] text-gray-500">{label}</p>
                </div>
              ))}
            </div>
          )
        })()}

        {/* 교육부 자료만 있는 학교 안내 */}
        {s.source_kind === 'scorecard' && (
          <div className="mt-4 rounded-xl border-2 border-amber-200 bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900">
            <p className="font-semibold">{t('교육부 공식 자료와 입학처·CDS 자료로 정리한 학교예요', 'Federal data plus admissions and CDS information')}</p>
            <p className="mt-0.5 text-amber-800">
              {t(
                `위치·학부생 수·합격률·학비·졸업률은 미국 교육부 College Scorecard(2026년 6월 발표) 기준이고, 시험 정책·지원 마감·보충 에세이·영어 시험·평가 요소 비중·국제학생 장학금은 각 대학 입학처 페이지와 공식 Common Data Set에서 정리했어요(2026년 9월). 확인하지 못한 항목은 표시하지 않았으니 학교 공식 사이트에서 확인해 주세요.`,
                'Location, enrollment, admit rate, tuition and graduation figures come from the U.S. Department of Education College Scorecard (June 2026 release); test policy, deadlines, supplemental essays, English tests, review factors and international scholarships come from each college’s admissions pages and official Common Data Set (September 2026). Items we could not verify are not shown — check the school’s official site.',
              )}
              {s.city && s.state ? ` (${s.city}, ${s.state}${s.ugds ? t(` · 학부생 ${s.ugds.toLocaleString()}명`, ` · ${s.ugds.toLocaleString()} undergrads`) : ''})` : ''}
            </p>
            {s.source_url && <a href={s.source_url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-amber-900 underline">{t('College Scorecard에서 보기 ↗', 'View on College Scorecard ↗')}</a>}
          </div>
        )}

        {/* 지도 — 지연 로딩 임베드 */}
        <div className="mt-4 overflow-hidden rounded-xl border-2 border-gray-200">
          <iframe
            title={t(`${s.name} 지도`, `${s.name} map`)}
            src={`https://www.google.com/maps?q=${encodeURIComponent(s.name)}&output=embed`}
            className="h-44 w-full"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>

        {(s.intro_ko || s.location_note) && (
          <div className="mt-4 space-y-1.5 text-sm leading-relaxed text-gray-600">
            {s.intro_ko && <p>{s.intro_ko}</p>}
            {s.location_note && <p>{s.location_note}</p>}
          </div>
        )}

        {/* 미술·디자인 전문학교: 개설 전공 + 포트폴리오 요구사항 (공식 입학처 확인분) */}
        {/* 이 대학의 음대 지원 정보 (음악 학교 가이드와 같은 데이터) */}
        {musicSchools.filter((m) => m.school_id === s.id).map((m) => (
          <div key={m.key} className="mt-5">
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">{t('음대 지원 (오디션)', 'Applying to the music school')}</p>
            <MusicSchoolCard s={m} />
          </div>
        ))}

        {(s.portfolio_req || (s.art_programs && s.art_programs.length > 0)) && (
          <div className="mt-5 rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5">
            {s.art_programs && s.art_programs.length > 0 && (
              <>
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-blue-700"><Palette size={14} strokeWidth={2} /> {t('개설 전공 (공식)', 'Majors offered (official)')}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {s.art_programs.map((k) => (
                    <span key={k} className="rounded-full bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-800 ring-1 ring-gray-200">{artProgramLabel(k)}</span>
                  ))}
                </div>
              </>
            )}
            {s.portfolio_req && (
              <>
                <p className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-blue-700 ${s.art_programs && s.art_programs.length > 0 ? 'mt-3' : ''}`}><ImageIcon size={14} strokeWidth={2} /> {t('포트폴리오 요구사항', 'Portfolio requirements')}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-800">{s.portfolio_req}</p>
              </>
            )}
            {s.portfolio_source_url && (
              <a href={s.portfolio_source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-blue-600 underline">
                {t('공식 출처 보기 ↗', 'View official source ↗')}
              </a>
            )}
            <p className="mt-1.5 text-[11px] text-gray-400">
              {t('요구사항은 매년 바뀔 수 있어요 — 지원 직전에 공식 페이지에서 꼭 재확인하세요.', 'Requirements can change every year — reconfirm on the official page right before you apply.')}
            </p>
          </div>
        )}

        {/* 보충 에세이 요구사항 (공식 확인분만 표시) */}
        {s.essay_req && (
          <PhoneFold className="mt-5" title={t('보충 에세이', 'Supplemental essays')} note={t('이 학교가 따로 요구하는 글', 'Extra writing this school asks for')} icon={<PenLine size={18} strokeWidth={2} />}>
          <div className="rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <PenLine size={14} strokeWidth={2} /> {t('보충 에세이 (Supplemental Essays)', 'Supplemental essays')}{s.essay_cycle ? ` · ${s.essay_cycle}` : ''}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-800">{s.essay_req}</p>
            {s.essay_change && (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
                {t('최근 변경', 'Recent change')}: {s.essay_change}
              </p>
            )}
            {s.essay_source_url && (
              <a href={s.essay_source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-blue-600 underline">
                {t('공식 출처 보기 ↗', 'View official source ↗')}
              </a>
            )}
            <p className="mt-1.5 text-[11px] text-gray-400">
              {t('문항은 매년 바뀔 수 있어요 — 지원 직전에 공식 페이지에서 꼭 재확인하세요.', 'Prompts can change every year — reconfirm on the official page right before you apply.')}
            </p>
          </div>
          </PhoneFold>
        )}

        {/* 인재상 카드 */}
        {s.what_they_value && s.what_they_value !== 'PLACEHOLDER' && (
          <div className="mt-5 rounded-xl bg-blue-600 px-4 py-4 text-white">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-200">
              {t('이 학교가 공식적으로 보는 것', 'What this school officially looks for')}
            </p>
            <p className="mt-2 text-sm leading-relaxed">{s.what_they_value}</p>
            {s.source_url && (
              <a
                href={s.source_url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-xs text-blue-200 underline"
              >
                {t('공식 출처 보기 ↗', 'View official source ↗')}
              </a>
            )}
          </div>
        )}

        {/* 폰: 핵심 숫자 표와 전공 직접 선발 주의를 접는 칸들보다 먼저 (넓은 화면은 아래 원래 자리) */}
        <div className="md:hidden">{facts}{directAdmit}</div>

        {/* 평가 요소 비중 (CDS C7) — 인재상 바로 아래 */}
        <PhoneFold className="mt-4" title={t('평가 요소 비중', 'What counts in admission')} note={t('성적·에세이·활동 가운데 무엇을 크게 보는지', 'How much grades, essays and activities weigh')} icon={<ListChecks size={18} strokeWidth={2} />}>
          <FactorsBlock school={s} gradYear={profile?.grad_year} />
        </PhoneFold>

        {/* 이번 입시 조기 전형 결과 — 학교가 공식 발표한 경우만 */}
        <div className="mt-4 empty:hidden">
          <EarlyResultBlock schoolId={s.id} />
        </div>

        {/* 학생이 직접 알려 준 합격 사례 — 있을 때만 */}
        <div className="mt-4 empty:hidden">
          <SchoolCasesLink schoolId={s.id} />
        </div>

        {/* 💰 재정지원 — 지원 신분에 맞는 부분만 (인재상 카드와 별개로 항상 표시) */}
        <div className="mt-4"><ViewAsToggle value={viewAs} onChange={setViewAs} /></div>
        <PhoneFold className="mt-3" title={viewAs === 'intl' ? t('국제학생 합격 통계·재정지원', 'International admits & aid') : t('합격 통계·재정지원', 'Admission numbers & aid')} icon={<Users size={18} strokeWidth={2} />}>
          <div className="flex flex-col gap-3 empty:hidden">
            {/* 🌍 국제학생 숫자 — 지원·합격·입학, 재학생 수, 재정지원 받은 비율 (CDS) */}
            {viewAs === 'intl'
              ? <IntlStatsBlock school={s} onSeeAll={() => setViewAs('domestic')} />
              : <DomStatsBlock schoolId={s.id} schoolState={s.state} myState={profile?.us_state && profile.us_state !== 'outside' ? profile.us_state : null} />}
            <AidBlock school={s} status={viewAs} />
          </div>
        </PhoneFold>
        {/* 1년 비용(국제학생 공식 예산)은 국제학생으로 볼 때만 — 시민권·영주권자는 아래 미국 학생 기준 칸을 봄 */}
        {viewAs === 'intl' && (
          <PhoneFold className="mt-3 max-md:mt-2" title={t('1년 예상 비용', 'Yearly cost')} note={t('국제학생 기준 학비·기숙사·생활비', 'Tuition, housing and living costs for international students')} icon={<Wallet size={18} strokeWidth={2} />}>
            <CostBlock schoolId={s.id} />
          </PhoneFold>
        )}
        <PhoneFold className="mt-3 max-md:mt-2" title={t('미국 학생 기준 비용·졸업 후', 'Cost & outcomes for US students')} note={t('시민권·영주권자 학비, 졸업률, 졸업 후 소득', 'Tuition for citizens and residents, graduation rate, earnings')} icon={<Landmark size={18} strokeWidth={2} />}>
          <UsStudentBlock schoolId={s.id} profile={profile} viewDomestic={viewAs === 'domestic'} />
        </PhoneFold>
        {viewAs === 'intl' && (
          <PhoneFold className="mt-3 max-md:mt-2" title={t('영어 시험 기준', 'English test rules')} note={t('TOEFL·IELTS·Duolingo 최저 점수와 면제', 'TOEFL, IELTS, Duolingo minimums and waivers')} icon={<Languages size={18} strokeWidth={2} />}>
            <EnglishBlock schoolId={s.id} inUs={!!profile?.school_in_us} />
          </PhoneFold>
        )}
        <PhoneFold className="mt-3 max-md:mt-2" title={t('이 학교는 이렇게 달라요', 'How this school differs')} note={t('GPA 계산 방식·추천서·원서', 'GPA method, recommendations, application')} icon={<Scale size={18} strokeWidth={2} />}>
          <PolicyBlock schoolId={s.id} />
        </PhoneFold>
        <PhoneFold className="mt-3 max-md:mt-2" title={t('고교 과목 요건', 'High school course requirements')} note={t('꼭 들어야 하는 과목과 권장 과목', 'Required and recommended courses')} icon={<BookOpen size={18} strokeWidth={2} />}>
          <RequirementsBlock schoolId={s.id} userId={userId} profile={profile} />
        </PhoneFold>
        <PhoneFold className="mt-3 max-md:mt-2" title={t('인터뷰', 'Interview')} icon={<MessagesSquare size={18} strokeWidth={2} />}>
          <InterviewBlock schoolId={s.id} domestic={viewAs === 'domestic'} />
        </PhoneFold>
        <PhoneFold className="mt-3 max-md:mt-2" title={t('AP 학점 인정', 'AP credit')} note={t('몇 점부터 학점으로 쳐 주는지', 'Which scores earn credit')} icon={<Award size={18} strokeWidth={2} />}>
          <ApCreditBlock schoolId={s.id} />
        </PhoneFold>
        <PhoneFold className="mt-3 max-md:mt-2" title={t('대회·프로그램', 'Competitions & programs')} note={t('이 대학이 운영하거나 공식 언급한 것', 'Run or officially mentioned by this school')} icon={<Trophy size={18} strokeWidth={2} />}>
          <SchoolPrograms schoolId={s.id} />
        </PhoneFold>

        <div className="hidden md:block">{facts}{directAdmit}</div>

        {/* F2: 비교 담기 (비로그인 포함) */}
        <div className="mt-5 flex items-center gap-2">
          <button
            onClick={() => {
              const next = toggleCompareId(compareIds, s.id)
              writeCompareIds(next)
              setCompareIds(next)
            }}
            className={`flex-1 rounded-xl border-2 px-4 py-3 text-sm font-semibold ${
              compareIds.includes(s.id)
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-blue-200 bg-blue-50 text-blue-700 active:bg-blue-100'
            }`}
          >
            {compareIds.includes(s.id) ? t('✓ 비교에 담김', '✓ Added to compare') : t('＋ 비교에 담기', '＋ Add to compare')}
            <span className="ml-1 font-normal opacity-80">({compareIds.length}/3)</span>
          </button>
          {compareIds.length >= 2 && (
            <button
              onClick={() => navigate(`/compare?ids=${compareIds.join(',')}`)}
              className="shrink-0 rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 active:bg-gray-50"
            >
              {t('비교하기 →', 'Compare →')}
            </button>
          )}
        </div>

        {/* 로그인: 목표 토글 */}
        {profile && (
          <button
            onClick={toggleTarget}
            disabled={togglePending}
            className={`mt-5 w-full rounded-xl border-2 px-4 py-3.5 font-semibold transition-colors ${
              isTargeted
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-gray-200 bg-white text-gray-700 active:bg-gray-50'
            } disabled:opacity-50`}
          >
            {isTargeted ? t('✓ 내 목표 학교예요 — 탭해서 제거', '✓ In my targets — tap to remove') : t('＋ 내 목표에 추가', '＋ Add to my targets')}
          </button>
        )}
        {/* 추가 직후: 티어(예측) 선택 — 이 선택이 곧 예측 기록 */}
        {fitPrompt && isTargeted && userId && (
          <div className="mt-2.5 rounded-xl border border-gray-200 bg-white px-3.5 py-3">
            <p className="text-xs font-medium text-gray-600">{t('네 생각엔 이 학교, 너한테 뭐야?', 'Your call — what is this school to you?')}</p>
            <div className="mt-2">
              <FitPicker userId={userId} schoolId={s.id} value={null} dataFit={null} onSaved={() => setFitPrompt(false)} />
            </div>
          </div>
        )}
      </div>

      {/* 하단 고정 전환 CTA */}
      <div className="bottom-nav-offset fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white/95 px-5 py-3 backdrop-blur">
        <button
          onClick={cta}
          className="mx-auto block w-full max-w-md rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white active:bg-blue-700"
        >
          {profile
            ? isTargeted
              ? t('내 목표 학교에서 이 학교 보기', 'See this school in my targets')
              : t('내 목표 학교 보기', 'See my target schools')
            : t('가입하고 더 많은 정보 보기', 'Sign up to see more')}
        </button>
      </div>
    </div>
  )
}
