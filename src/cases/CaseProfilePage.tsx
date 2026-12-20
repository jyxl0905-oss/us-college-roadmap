import { useEffect, type ReactNode } from 'react'
import { LockKeyhole } from 'lucide-react'
import { t } from '../i18n'
import { goBack, navigate, slugify } from '../lib/router'
import EmailStep from '../auth/EmailStep'
import SchoolLogo from '../browse/SchoolLogo'
import { PageSkeleton } from '../ui/Skeleton'
import { nthLabel } from './nth'
import { useCases, type KE } from './admitCases'
import { L, ORDER, Ranks, SchoolTile, aboutLine, caseMajor, hasRanks, idx, resultLabel, resultTone, schoolName } from './caseParts'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border-2 border-gray-200 bg-white px-4 py-4">
      <h2 className="text-[15px] font-bold text-gray-900">{title}</h2>
      <div className="mt-2.5">{children}</div>
    </section>
  )
}
function Stat({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-xl bg-gray-50 px-3 py-2.5">
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className={`mt-0.5 font-bold tabular-nums text-gray-900 ${small ? 'text-sm leading-7' : 'text-xl'}`}>{value}</dd>
    </div>
  )
}
const List = ({ items }: { items: KE[] }) => <ul className="flex list-disc flex-col gap-1.5 pl-4 text-sm leading-relaxed text-gray-800">{items.map((a, i) => <li key={i}>{L(a)}</li>)}</ul>
const Text = ({ p }: { p: KE }) => <p className="text-sm leading-relaxed text-gray-800">{L(p)}</p>

// /guide/cases/번호 — 합격자 한 명의 프로필. 성적·시험·활동(detail)은 로그인한 사람만 (DB 권한으로도 막혀 있음)
// 학생이 알려 준 칸만 보이고, 없는 칸은 빈칸으로 두지 않고 숨김
export default function CaseProfilePage({ id, loggedIn }: { id: number; loggedIn: boolean }) {
  const cases = useCases(true, loggedIn)
  const c = cases?.find((x) => x.id === id)

  useEffect(() => {
    document.title = t('합격자 프로필 | 미국 대입 로드맵', 'Admitted student profile | US College Roadmap')
    return () => { document.title = t('미국 대입 로드맵 — 미국 대학 입시 무료 관리 툴', 'US College Roadmap — free US college admissions planner') }
  }, [])

  if (cases === null) return <PageSkeleton />
  if (!c)
    return (
      <div className="min-h-dvh bg-gray-50 px-5 py-16 text-center">
        <p className="text-sm text-gray-500">{t('이 사례를 찾지 못했어요.', 'We couldn’t find this profile.')}</p>
        <button onClick={() => navigate('/guide/cases')} className="mt-4 text-sm font-semibold text-blue-600 underline">{t('합격 사례 전체 보기', 'See all admitted students')}</button>
      </div>
    )

  const d = { ...c.data, ...c.detail }
  const results = [...c.data.results].sort((a, b) => ORDER.indexOf(a.result) - ORDER.indexOf(b.result))
  const major = caseMajor(d)
  const aps = d.ap_names ?? []
  const missing = d.ap_count && aps.length ? d.ap_count - aps.length : 0
  const grades = d.gpa_by_grade ?? []
  const hasScores = !!(d.gpa_uw || d.gpa_w || d.gpa || d.tests || d.sat_not_submitted || d.english || d.ap_count)

  return (
    <div className="min-h-dvh bg-gray-50">
      <div className="mx-auto max-w-md px-5 py-6 pb-16 lg:max-w-2xl">
        <div className="flex items-center gap-3">
          <button onClick={() => goBack('/guide/cases')} aria-label={t('뒤로', 'Back')} className="rounded-lg p-2 text-gray-500 active:bg-gray-100">←</button>
          <h1 className="text-xl font-bold text-gray-900">{d.no ? t(`${nthLabel(d.no)} 합격자 프로필`, `Admitted student ${nthLabel(d.no)}`) : t('합격자 프로필', 'Admitted student')}</h1>
        </div>

        <div data-case-profile={c.id} className="mt-4 flex flex-col gap-3">
          <section className="rounded-2xl border-2 border-gray-200 bg-white px-4 py-4">
            {major && <h2 className="text-[15px] font-bold text-gray-900">{major}</h2>}
            <p className="mt-0.5 text-xs text-gray-500">{aboutLine(d)}</p>
            <ul data-case-schools className={`mt-3 grid gap-1 ${results.length === 1 ? 'grid-cols-1' : results.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {results.map((r) => (
                <li key={`${r.school_id}-${r.round ?? ''}`}>
                  <SchoolTile id={r.school_id} size={52} badge={`${r.round ? `${r.round} ` : ''}${resultLabel(r.result)}`} tone={resultTone[r.result]} note={r.enrolled ? t('진학', 'Enrolled') : undefined} onClick={() => navigate(`/schools/${slugify(idx.get(r.school_id)?.name ?? '')}`)} label={t(`${schoolName(r.school_id)} 학교 정보 보기`, `About ${schoolName(r.school_id)}`)} showRank />
                </li>
              ))}
            </ul>
            {results.filter((r) => r.result === 'accepted' && hasRanks(r)).map((r) => (
              <div key={r.school_id} data-case-rank-of={r.school_id}>
                {results.length > 1 && <p className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-3 text-sm font-bold text-gray-900"><SchoolLogo schoolId={r.school_id} name={schoolName(r.school_id)} size={22} />{schoolName(r.school_id)}</p>}
                <div className={results.length > 1 ? '-mt-1' : ''}><Ranks r={r} /></div>
              </div>
            ))}
          </section>

          {!loggedIn && c.has_detail && (
            <section data-case-locked className="rounded-2xl border-2 border-gray-200 bg-white px-4 py-4">
              <p className="flex items-start gap-1.5 text-[13px] leading-relaxed text-gray-600"><LockKeyhole size={14} strokeWidth={2} className="mt-0.5 shrink-0" />{t('성적·시험·활동은 로그인하면 볼 수 있어요.', 'Log in to see grades, tests and activities.')}</p>
              <div className="mt-3"><EmailStep redirectPath={`/guide/cases/${c.id}`} title={t('로그인하고 프로필을 자세히 보세요', 'Log in to see the full profile')} /></div>
            </section>
          )}
          {!c.has_detail && <p className="rounded-2xl border-2 border-dashed border-gray-200 px-4 py-5 text-center text-xs text-gray-500">{t('성적·활동 같은 더 자세한 정보는 아직 없어요.', 'No further details yet.')}</p>}

          {hasScores && (
            <Section title={t('성적·시험', 'Grades & tests')}>
              <dl data-case-scores className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {d.gpa_uw && <Stat label={t('GPA (unweighted)', 'GPA (unweighted)')} value={d.gpa_uw} />}
                {d.gpa_w && <Stat label={t('GPA (weighted)', 'GPA (weighted)')} value={d.gpa_w} />}
                {d.ap_count && <Stat label="AP" value={t(`${d.ap_count}개`, `${d.ap_count}`)} />}
                {d.tests ? <Stat label="SAT·ACT" value={d.tests} small /> : d.sat_not_submitted && <Stat label="SAT" value={t('제출 안 함', 'Not submitted')} small />}
                {d.english && <Stat label={t('영어 시험', 'English test')} value={d.english} small />}
              </dl>
              {d.gpa && <p className="mt-2.5 text-sm leading-relaxed text-gray-800">{L(d.gpa)}</p>}
            </Section>
          )}
          {grades.length > 0 && (
            <Section title={t('학년별 GPA', 'GPA by grade')}>
              <dl data-case-grades className="divide-y divide-gray-100">
                {grades.map((g) => (
                  <div key={g.grade} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                    <dt className="text-gray-600">{t(`${g.grade}학년`, `Grade ${g.grade}`)}</dt>
                    <dd className="font-bold tabular-nums text-gray-900">{[g.uw && `${g.uw} (unweighted)`, g.w && `${g.w} (weighted)`].filter(Boolean).join(' · ')}</dd>
                  </div>
                ))}
              </dl>
            </Section>
          )}
          {aps.length > 0 && (
            <Section title={t('들은 AP 과목', 'AP courses')}>
              <ul data-case-aps className="flex flex-wrap gap-1.5">{aps.map((a) => <li key={a} className="rounded-full bg-blue-50 px-3 py-1.5 text-[13px] font-semibold text-blue-700">{a}</li>)}</ul>
              {missing > 0 && <p className="mt-2 text-xs text-gray-500">{t(`${d.ap_count}개 중 학생이 알려 준 ${aps.length}과목이에요.`, `${aps.length} of ${d.ap_count}, as shared by the student.`)}</p>}
            </Section>
          )}
          {d.courses && <Section title={t('과목', 'Courses')}><Text p={d.courses} /></Section>}
          {!!d.activities?.length && <Section title={t('대표 활동', 'Main activities')}><List items={d.activities} /></Section>}
          {!!d.honors?.length && <Section title={t('수상', 'Honors')}><List items={d.honors} /></Section>}
          {d.started && <Section title={t('원서 쓰기 시작한 시기', 'When they started writing')}><Text p={d.started} /></Section>}
          {d.essay && <Section title={t('에세이', 'Essay')}><Text p={d.essay} /></Section>}
          {d.tip && <Section title={t('학생의 한마디', 'In their words')}><Text p={d.tip} /></Section>}

          <p data-case-consent className="rounded-lg bg-amber-50 px-3 py-2 text-[12px] leading-relaxed text-amber-900"><strong className="block font-semibold">{t('학생 본인의 허락을 받고 올린 정보예요.', 'Posted with the student’s permission.')}</strong>{t('합격한 학생이 직접 알려 준 내용이고 대학의 공식 자료가 아니에요. 점수가 비슷해도 결과는 다를 수 있어요.', 'Shared directly by the admitted student, not official college data. Similar scores can lead to different results.')}</p>
        </div>
      </div>
    </div>
  )
}
