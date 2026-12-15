import { useEffect, useState } from 'react'
import { ChevronRight, ExternalLink, LockKeyhole, UserCheck } from 'lucide-react'
import { t } from '../i18n'
import { goBack, navigate, slugify } from '../lib/router'
import { majorLabel } from '../data/majors'
import schoolsIndex from '../data/schools.index.json'
import SchoolLogo from '../browse/SchoolLogo'
import { USNEWS_EDITION } from '../browse/rankGroups'
import EmailStep from '../auth/EmailStep'
import { PageSkeleton } from '../ui/Skeleton'
import { nthLabel } from './nth'
import { acceptedAt, useCases, type AdmitCase, type CaseResult, type KE, type SourcedRank } from './admitCases'

const idx = new Map((schoolsIndex as unknown as { id: number; name: string; name_ko: string | null; usnews_rank: number | null; lac_rank?: number | null }[]).map((s) => [s.id, s]))
const schoolName = (id: number) => { const s = idx.get(id); return s ? t(s.name_ko ?? s.name, s.name) : '' }
const L = (p: KE | undefined) => (p ? t(p[0], p[1]) : '')
const ORDER: CaseResult[] = ['accepted', 'waitlisted', 'deferred', 'rejected']
const resultLabel = (r: CaseResult) => ({ accepted: t('합격', 'Accepted'), waitlisted: t('대기', 'Waitlisted'), deferred: t('보류', 'Deferred'), rejected: t('불합격', 'Denied') })[r]
const resultTone: Record<CaseResult, string> = { accepted: 'bg-green-50 text-green-800', waitlisted: 'bg-amber-50 text-amber-800', deferred: 'bg-amber-50 text-amber-800', rejected: 'bg-gray-100 text-gray-600' }

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-2">
      <dt className="w-20 shrink-0 text-xs font-semibold leading-5 text-gray-500">{label}</dt>
      <dd className="min-w-0 flex-1 text-[13px] leading-5 text-gray-800">{children}</dd>
    </div>
  )
}

// 발표 기관·연도판·출처 링크가 붙은 순위 한 칸
function SourcedRankItem({ label, m }: { label: string; m: SourcedRank }) {
  return (
    <div className="rounded-lg bg-gray-50 px-3 py-2">
      <dt className="text-[11px] text-gray-500">{label}</dt>
      <dd className="text-sm font-bold text-gray-900">{t(`${m.rank}위`, `#${m.rank}`)} <span className="text-[11px] font-normal text-gray-400">{m.publisher} {m.edition}</span></dd>
      {(m.of || m.note) && <dd className="text-[11px] leading-relaxed text-gray-500">{[m.of ? t(`${m.of}곳 중`, `of ${m.of} schools`) : '', m.note ? t(...m.note) : ''].filter(Boolean).join(' · ')}</dd>}
      <dd className="mt-1"><a data-rank-source href={m.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 py-1 text-xs font-semibold text-blue-600 underline">{t('출처 바로가기', 'View source')}<ExternalLink size={12} strokeWidth={2.2} /></a></dd>
    </div>
  )
}

// 학교 순위(US News, 없으면 출처가 있는 다른 순위) + 전공 순위(출처가 있을 때만)
function Ranks({ r }: { r: AdmitCase['data']['results'][number] }) {
  const s = idx.get(r.school_id)
  const lac = s?.lac_rank != null
  const rank = s?.lac_rank ?? s?.usnews_rank
  const m = r.major_rank
  const alt = rank == null ? r.school_rank : undefined
  if (rank == null && !alt && !m) return null
  return (
    <dl data-case-ranks className={`mt-3 grid gap-2 ${(rank != null || alt) && m ? 'grid-cols-2' : ''}`}>
      {rank != null && (
        <div className="rounded-lg bg-gray-50 px-3 py-2">
          <dt className="text-[11px] text-gray-500">{lac ? t('학교 순위 (리버럴 아츠)', 'School rank (liberal arts)') : t('학교 순위 (미국 종합대)', 'School rank (national)')}</dt>
          <dd className="text-sm font-bold text-gray-900">{t(`${rank}위`, `#${rank}`)} <span className="text-[11px] font-normal text-gray-400">US News {USNEWS_EDITION}</span></dd>
        </div>
      )}
      {alt && <SourcedRankItem label={L(alt.label)} m={alt} />}
      {m && <SourcedRankItem label={t('전공 순위 (전미)', 'Major rank (U.S.)')} m={m} />}
    </dl>
  )
}

function CaseCard({ c, loggedIn, onLogin }: { c: AdmitCase; loggedIn: boolean; onLogin: () => void }) {
  const d = { ...c.data, ...(loggedIn ? c.detail : null) }
  const results = [...d.results].sort((a, b) => ORDER.indexOf(a.result) - ORDER.indexOf(b.result))
  const about = [
    t(`${d.entry_year}년 입학`, `Entering ${d.entry_year}`),
    d.status && (d.status === 'intl' ? (d.korean ? t('한국 국제학생', 'International student from Korea') : t('국제학생', 'International')) : t('미국 시민권·영주권', 'U.S. citizen/PR')),
    L(d.hs_type),
  ].filter(Boolean).join(' · ')
  const only = results.length === 1 ? results[0] : null // 학교가 한 곳이면 로고를 크게
  const toSchool = (id: number) => navigate(`/schools/${slugify(idx.get(id)?.name ?? '')}`)
  const aboutSchool = (id: number) => t(`${schoolName(id)} 학교 정보 보기`, `About ${schoolName(id)}`)
  const hasDetail = !!(d.started || d.gpa || d.tests || d.english || d.courses || d.activities?.length || d.honors?.length || d.essay || d.tip)
  const list = (items: KE[]) => <ul className="flex flex-col gap-1">{items.map((a, i) => <li key={i}>{L(a)}</li>)}</ul>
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
            {d.major && <h2 className="mt-0.5 text-sm font-semibold text-gray-700">{majorLabel(d.major)}</h2>}
            <p className="mt-0.5 text-xs text-gray-500">{about}</p>
          </div>
        </div>
      ) : (<>
      <p className="text-xs text-gray-500">{about}</p>
      {d.major && <h2 className="mt-0.5 text-[15px] font-bold text-gray-900">{majorLabel(d.major)}</h2>}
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
      {hasDetail && <dl className="mt-3 divide-y divide-gray-100 border-t border-gray-100">
        {d.started && <Row label={t('원서 쓰기 시작', 'Started writing')}>{L(d.started)}</Row>}
        {d.gpa && <Row label="GPA">{L(d.gpa)}</Row>}
        {d.tests && <Row label="SAT·ACT">{d.tests}</Row>}
        {d.english && <Row label={t('영어 시험', 'English')}>{d.english}</Row>}
        {d.courses && <Row label={t('과목', 'Courses')}>{L(d.courses)}</Row>}
        {!!d.activities?.length && <Row label={t('활동', 'Activities')}>{list(d.activities)}</Row>}
        {!!d.honors?.length && <Row label={t('수상', 'Honors')}>{list(d.honors)}</Row>}
        {d.essay && <Row label={t('에세이', 'Essay')}>{L(d.essay)}</Row>}
        {d.tip && <Row label={t('학생의 말', 'In their words')}>{L(d.tip)}</Row>}
      </dl>}
      {!loggedIn ? (
        <div className="mt-3 border-t border-gray-100 pt-3">
          <p className="flex items-start gap-1.5 text-xs leading-relaxed text-gray-500">
            <LockKeyhole size={13} strokeWidth={2} className="mt-0.5 shrink-0" />
            {c.has_detail ? t('성적·활동 같은 더 자세한 정보는 로그인하면 볼 수 있어요.', 'Log in to see more, such as scores and activities.') : t('성적·활동 같은 더 자세한 정보는 추가되는 대로 로그인한 분께 보여 드려요.', 'Details such as scores and activities will show to logged-in users once added.')}
          </p>
          <button data-case-login onClick={onLogin} className="mt-2.5 w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white active:bg-blue-700">{t('로그인하고 더 보기', 'Log in to see more')}</button>
        </div>
      ) : !c.has_detail && (
        <p className="mt-3 border-t border-gray-100 pt-3 text-xs leading-relaxed text-gray-500">{t('성적·활동 같은 더 자세한 정보는 아직 없어요. 학생이 알려 주는 대로 추가할게요.', 'No further details yet. We’ll add them as the student shares them.')}</p>
      )}
    </article>
  )
}

// /guide/cases — 합격 사례. 공식 자료가 아니라 학생이 직접 알려 준 내용이라는 점을 항상 밝힘
export default function AdmitCasesPage({ loggedIn }: { loggedIn: boolean }) {
  const cases = useCases(true, loggedIn)
  const [login, setLogin] = useState(false) // '로그인하고 더 보기'를 누른 상태
  const [school, setSchool] = useState(() => Number(new URLSearchParams(window.location.search).get('school')) || 0)
  const [major, setMajor] = useState('')

  useEffect(() => {
    document.title = t('미국 대학 합격 사례 | 미국 대입 로드맵', 'Admitted student profiles | US College Roadmap')
    return () => { document.title = t('미국 대입 로드맵 — 미국 대학 입시 무료 관리 툴', 'US College Roadmap — free US college admissions planner') }
  }, [])

  if (login && !loggedIn)
    return (
      <div className="min-h-dvh bg-gray-50">
        <div className="mx-auto max-w-md px-5 py-6 pb-16">
          <button onClick={() => setLogin(false)} aria-label={t('뒤로', 'Back')} className="mb-2 rounded-lg p-2 text-gray-500 active:bg-gray-100">←</button>
          <EmailStep redirectPath="/guide/cases" title={t('로그인하고 합격 사례를 더 보세요', 'Log in to see more of this profile')} />
        </div>
      </div>
    )
  if (cases === null) return <PageSkeleton />

  const schoolIds = [...new Set(cases.flatMap((c) => c.data.results.filter((r) => r.result === 'accepted').map((r) => r.school_id)))].sort((a, b) => schoolName(a).localeCompare(schoolName(b)))
  const majors = [...new Set(cases.map((c) => c.data.major).filter((m): m is string => !!m))]
  const pickedSchool = schoolIds.includes(school) ? school : 0
  const list = cases.filter((c) => (!pickedSchool || acceptedAt(c, pickedSchool)) && (!major || c.data.major === major))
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
                    {majors.map((m) => <option key={m} value={m}>{majorLabel(m)}</option>)}
                  </select>
                )}
              </div>
            )}
            <div className="mt-4 grid gap-3 lg:grid-cols-2 lg:items-start">
              {list.map((c) => <CaseCard key={c.id} c={c} loggedIn={loggedIn} onLogin={() => { setLogin(true); window.scrollTo(0, 0) }} />)}
            </div>
            {list.length === 0 && <p className="py-8 text-center text-sm text-gray-400">{t('조건에 맞는 사례가 없어요.', 'No cases match.')}</p>}
          </>
        )}
      </div>
    </div>
  )
}
