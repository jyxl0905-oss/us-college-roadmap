import { useEffect, useState } from 'react'
import { ChevronRight, UserCheck } from 'lucide-react'
import { t } from '../i18n'
import { goBack, navigate, slugify } from '../lib/router'
import SchoolLogo from '../browse/SchoolLogo'
import { PageSkeleton } from '../ui/Skeleton'
import { nthLabel } from './nth'
import { acceptedAt, useCases, type AdmitCase } from './admitCases'
import { ORDER, Ranks, aboutLine, caseMajor, idx, resultLabel, resultTone, schoolName } from './caseParts'

// 목록 카드에는 학교·전공·순위만. 성적·시험·활동은 '프로필 자세히 보기' 화면(/guide/cases/번호)에서
function CaseCard({ c }: { c: AdmitCase }) {
  const d = c.data
  const results = [...d.results].sort((a, b) => ORDER.indexOf(a.result) - ORDER.indexOf(b.result))
  const major = caseMajor(d)
  const only = results.length === 1 ? results[0] : null // 학교가 한 곳이면 로고를 크게
  const toSchool = (id: number) => navigate(`/schools/${slugify(idx.get(id)?.name ?? '')}`)
  const aboutSchool = (id: number) => t(`${schoolName(id)} 학교 정보 보기`, `About ${schoolName(id)}`)
  return (
    <article data-case={c.id} className="rounded-2xl border-2 border-gray-200 bg-white px-4 py-4">
      {d.no && <p className="mb-3 border-b border-gray-100 pb-2.5 text-sm font-bold text-blue-700">{t(`${nthLabel(d.no)} 합격 사례자`, `Admitted student ${nthLabel(d.no)}`)}</p>}
      {only ? (
        <div className="flex items-center gap-3.5">
          <button data-case-school onClick={() => toSchool(only.school_id)} aria-label={aboutSchool(only.school_id)} title={aboutSchool(only.school_id)} className="shrink-0 rounded-full hover:opacity-80 active:opacity-70"><SchoolLogo schoolId={only.school_id} name={schoolName(only.school_id)} size={52} /></button>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <button onClick={() => toSchool(only.school_id)} className="min-w-0 text-left text-base font-bold leading-snug text-gray-900">{schoolName(only.school_id)}<ChevronRight size={16} strokeWidth={2.2} className="-mt-0.5 ml-0.5 inline text-gray-400" /></button>
              <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${resultTone[only.result]}`}>{only.round ? `${only.round} ` : ''}{resultLabel(only.result)}</span>
            </div>
            {major && <h2 className="mt-0.5 text-sm font-semibold text-gray-700">{major}</h2>}
            <p className="mt-0.5 text-xs text-gray-500">{aboutLine(d)}</p>
          </div>
        </div>
      ) : (<>
      <p className="text-xs text-gray-500">{aboutLine(d)}</p>
      {major && <h2 className="mt-0.5 text-[15px] font-bold text-gray-900">{major}</h2>}
      <ul className="mt-2.5 flex flex-col gap-1.5">
        {results.map((r) => (
          <li key={`${r.school_id}-${r.round ?? ''}`} className="flex items-center gap-2">
            <button data-case-school onClick={() => toSchool(r.school_id)} aria-label={aboutSchool(r.school_id)} title={aboutSchool(r.school_id)} className="shrink-0 rounded-full hover:opacity-80 active:opacity-70"><SchoolLogo schoolId={r.school_id} name={schoolName(r.school_id)} size={22} /></button>
            <button onClick={() => toSchool(r.school_id)} className={`min-w-0 truncate text-left text-sm ${r.result === 'accepted' ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>{schoolName(r.school_id)}</button>
            {r.enrolled && <span className="shrink-0 text-[11px] font-semibold text-blue-700">{t('진학', 'Enrolled')}</span>}
            <span className="ml-auto shrink-0 text-xs text-gray-500">{r.round}</span>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${resultTone[r.result]}`}>{resultLabel(r.result)}</span>
          </li>
        ))}
      </ul>
      </>)}
      {only && <Ranks r={only} />}
      {c.has_detail ? (
        <button data-case-open={c.id} onClick={() => navigate(`/guide/cases/${c.id}`)} className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white active:bg-blue-700">{t('합격자 프로필 자세히 보기', 'See the full profile')}<ChevronRight size={16} strokeWidth={2.2} /></button>
      ) : (
        <p className="mt-3 border-t border-gray-100 pt-3 text-xs leading-relaxed text-gray-500">{t('성적·활동 같은 더 자세한 정보는 아직 없어요. 학생이 알려 주는 대로 추가할게요.', 'No further details yet. We’ll add them as the student shares them.')}</p>
      )}
    </article>
  )
}

// /guide/cases — 합격 사례. 공식 자료가 아니라 학생이 직접 알려 준 내용이라는 점을 항상 밝힘
export default function AdmitCasesPage() {
  const cases = useCases()
  const [school, setSchool] = useState(() => Number(new URLSearchParams(window.location.search).get('school')) || 0)
  const [major, setMajor] = useState('')

  useEffect(() => {
    document.title = t('미국 대학 합격 사례 | 미국 대입 로드맵', 'Admitted student profiles | US College Roadmap')
    return () => { document.title = t('미국 대입 로드맵 — 미국 대학 입시 무료 관리 툴', 'US College Roadmap — free US college admissions planner') }
  }, [])

  if (cases === null) return <PageSkeleton />

  const schoolIds = [...new Set(cases.flatMap((c) => c.data.results.filter((r) => r.result === 'accepted').map((r) => r.school_id)))].sort((a, b) => schoolName(a).localeCompare(schoolName(b)))
  const majors = [...new Set(cases.map((c) => caseMajor(c.data)).filter(Boolean))]
  const pickedSchool = schoolIds.includes(school) ? school : 0
  const list = cases.filter((c) => (!pickedSchool || acceptedAt(c, pickedSchool)) && (!major || caseMajor(c.data) === major))
  const selectCls = 'min-w-0 flex-1 rounded-lg border-2 border-gray-200 bg-white px-2.5 py-2 text-[13px] font-semibold text-gray-700'

  return (
    <div className="min-h-dvh bg-gray-50">
      <div className="mx-auto max-w-md px-5 py-6 pb-16 lg:max-w-4xl">
        <div className="flex items-center gap-3">
          <button onClick={() => goBack('/')} aria-label={t('뒤로', 'Back')} className="rounded-lg p-2 text-gray-500 active:bg-gray-100">←</button>
          <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900"><UserCheck size={21} strokeWidth={2} />{t('합격 사례', 'Admitted students')}</h1>
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-gray-600">
          {t('합격한 학생이 직접 알려 준 내용이에요. 동의를 받고, 이름과 고등학교 이름은 빼고 실었어요.', 'Shared directly by admitted students, with their consent and without names or high schools.')}
        </p>
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[12px] leading-relaxed text-amber-900">
          {t('대학의 공식 자료가 아니고, 몇 명의 경우라 전체 합격생을 대표하지 않아요. 점수나 활동이 비슷해도 결과는 다를 수 있어요.', 'This is not official college data, and a few cases don’t represent all admitted students. Similar scores and activities can lead to different results.')}
        </p>

        {cases.length === 0 ? (
          <p className="mt-6 rounded-2xl border-2 border-dashed border-gray-200 px-4 py-8 text-center text-sm text-gray-400">{t('아직 올라온 사례가 없어요.', 'No cases yet.')}</p>
        ) : (
          <>
            {cases.length > 1 && (
              <div className="mt-4 flex gap-2">
                <select value={pickedSchool} onChange={(e) => setSchool(Number(e.target.value))} aria-label={t('합격 학교', 'Accepted at')} className={selectCls}>
                  <option value={0}>{t('모든 학교', 'All schools')}</option>
                  {schoolIds.map((id) => <option key={id} value={id}>{schoolName(id)}</option>)}
                </select>
                {majors.length > 1 && (
                  <select value={major} onChange={(e) => setMajor(e.target.value)} aria-label={t('전공', 'Major')} className={selectCls}>
                    <option value="">{t('모든 전공', 'All majors')}</option>
                    {majors.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                )}
              </div>
            )}
            <div className="mt-4 grid gap-3 lg:grid-cols-2 lg:items-start">
              {list.map((c) => <CaseCard key={c.id} c={c} />)}
            </div>
            {list.length === 0 && <p className="py-8 text-center text-sm text-gray-400">{t('조건에 맞는 사례가 없어요.', 'No cases match.')}</p>}
          </>
        )}
      </div>
    </div>
  )
}
