import { X, CalendarPlus, Check, Hourglass, BookOpen } from 'lucide-react'
import { PageSkeleton } from '../ui/Skeleton'
import { useEffect, useRef, useState } from 'react'
import AppShell from './AppShell'
import CourseNameInput from './CourseNameInput'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import { profileGrade, saveProfile, type ProfileRow } from '../lib/profile'
import {
  insertRow, updateRow, deleteRow, loadAppRecords, bestSat, satBandFromScore,
  type TestScore, type TestKind, type Course,
} from './appData'
import GradeCard from '../account/GradeCard'
import { currentGrade, hasApCourse, pendingApCourses, plannedApCourses } from './apPending'

interface TestingTabProps {
  userId: string
  profile: ProfileRow
  onProfileChange: (p: ProfileRow) => void
}

const kindKo: Record<TestKind, string> = { sat: 'SAT', act: 'ACT', toefl: 'TOEFL', ielts: 'IELTS', ap: 'AP' }

// 한 줄의 뜻: 점수 있음(total) = 본 시험 / 점수 없이 날짜만 = 응시 예정 / 둘 다 없음 = "준비 중" 표시
const isPlanned = (x: TestScore) => x.total === null && x.taken_on !== null
const isPrep = (x: TestScore) => x.total === null && x.taken_on === null && !x.subject
// 독학(셀프 스터디)으로 준비하는 AP 과목 — 과목 이름만 있고 날짜·점수는 아직 없는 줄
const isSelfAp = (x: TestScore) => x.kind === 'ap' && x.total === null && x.taken_on === null && !!x.subject
const today = () => new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD (내 시간대)
const daysUntil = (d: string) => Math.round((new Date(`${d}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86400000)
// 공식 시험 일정 (날짜는 매년 바뀌어서 직접 적지 않고 공식 페이지로 연결)
const DATE_LINKS: Partial<Record<TestKind, string>> = {
  sat: 'https://satsuite.collegeboard.org/sat/dates-deadlines',
  ap: 'https://apcentral.collegeboard.org/exam-administration-ordering-scores/exam-dates',
}

// ACT 영역 표기 (컴포지트는 4영역 평균이라 합계 검증은 하지 않음)
const ACT_SECTIONS = [
  { key: 'english', ko: '영어', en: 'English' },
  { key: 'math', ko: '수학', en: 'Math' },
  { key: 'reading', ko: '독해', en: 'Reading' },
  { key: 'science', ko: '과학', en: 'Science' },
] as const

// F5 시험 — SAT·TOEFL/IELTS·AP 실제 점수 기록. 기록이 생기면 프로필 밴드·상태를 자동 파생
export default function TestingTab({ userId, profile, onProfileChange }: TestingTabProps) {
  const [tests, setTests] = useState<TestScore[] | null>(null)
  const [adding, setAdding] = useState<TestKind | null>(null)
  const [planning, setPlanning] = useState<TestKind | null>(null) // 응시 예정일 입력 중인 시험
  const [scoring, setScoring] = useState<number | null>(null) // 점수를 입력 중인 응시 예정 줄
  const [courses, setCourses] = useState<Course[]>([]) // 학업 탭에 적은 과목 (듣는 AP 표시용)
  const [apOpen, setApOpen] = useState<{ name: string; mode: 'score' | 'plan' } | null>(null) // 듣는 AP 과목에서 연 입력 칸
  const [selfName, setSelfName] = useState<string | null>(null) // 독학 AP 과목 추가 칸 (null = 닫힘)
  const [nextAp, setNextAp] = useState<{ name: string; grade: number } | null>(null) // 들을 예정인 AP 과목 추가 칸 (null = 닫힘)
  const [showEng, setShowEng] = useState(false) // 영어 시험 칸 펼침 — 훅은 아래 "불러오는 중" return보다 위에 있어야 함
  const busyRef = useRef(false) // 저장·삭제 중복 요청 방지 (더블탭)

  useEffect(() => {
    loadAppRecords(userId).then((r) => { setTests(r.tests); setCourses(r.courses) }).catch(() => { /* 전역 안내 띠가 표시함 */ })
  }, [userId])

  // 기록 → 프로필 파생 (sat_status/sat_band, toefl_status, ap_completed)
  const syncProfile = async (list: TestScore[]) => {
    const best = bestSat(list)
    const hasToefl = list.some((t) => (t.kind === 'toefl' || t.kind === 'ielts') && t.total !== null)
    // 점수는 없지만 "준비 중" 표시나 응시 예정일이 있으면 프로필도 '공부 중'으로
    const satOpen = list.some((t) => (t.kind === 'sat' || t.kind === 'act') && t.total === null)
    const engOpen = list.some((t) => (t.kind === 'toefl' || t.kind === 'ielts') && t.total === null)
    const apCount = list.filter((t) => t.kind === 'ap' && t.total !== null).length
    const next: ProfileRow = {
      ...profile,
      sat_status: best ? 'taken' : satOpen && profile.sat_status !== 'taken' ? 'studying' : profile.sat_status,
      sat_band: best && best.total !== null ? satBandFromScore(Number(best.total)) : profile.sat_band,
      toefl_status: hasToefl ? 'scored' : engOpen && profile.toefl_status !== 'scored' && profile.toefl_status !== 'exempt' ? 'studying' : profile.toefl_status,
      ap_completed: apCount > 0 ? Math.max(apCount, profile.ap_completed ?? 0) : profile.ap_completed,
    }
    if (JSON.stringify(next) !== JSON.stringify(profile)) {
      try {
        await saveProfile(userId, next)
        onProfileChange(next)
      } catch (e) {
        // 점수 기록은 저장됐고 프로필 파생만 실패 — 다음 저장 때 다시 시도됨
        alert(t(`프로필 반영에 실패했어요. 네트워크를 확인해 주세요.\n(${(e as Error).message})`, `Failed to update your profile. Check your connection.\n(${(e as Error).message})`))
      }
    }
  }

  if (!tests) return <AppShell tab="testing" title={t('시험', 'Testing')}><PageSkeleton compact /></AppShell>

  // 응시 예정(가까운 날짜부터) → 점수 기록(최근 응시일부터, 미입력은 뒤로)
  const sortTests = (list: TestScore[]) =>
    [...list].sort((a, b) => {
      if (isPlanned(a) !== isPlanned(b)) return isPlanned(a) ? -1 : 1
      if (isPlanned(a)) return (a.taken_on ?? '').localeCompare(b.taken_on ?? '')
      return (b.taken_on ?? '').localeCompare(a.taken_on ?? '') || b.id - a.id
    })

  const add = async (row: Omit<TestScore, 'id'>) => {
    if (busyRef.current) return
    busyRef.current = true
    try {
      const saved = await insertRow<TestScore>('test_scores', userId, row)
      if (saved) {
        const list = sortTests([saved, ...tests])
        setTests(list)
        setAdding(null)
        setPlanning(null)
        setApOpen(null)
        await syncProfile(list)
      } else {
        setAdding(null)
        setPlanning(null)
      }
    } catch { /* insertRow가 이미 alert — 폼 유지 */ } finally { busyRef.current = false }
  }
  // 응시 예정 줄에 점수를 적어 '본 시험'으로 바꿈
  const fillScore = async (id: number, row: Omit<TestScore, 'id'>) => {
    if (busyRef.current) return
    busyRef.current = true
    try {
      await updateRow<TestScore>('test_scores', id, row)
      const list = sortTests(tests.map((x) => (x.id === id ? { ...x, ...row } : x)))
      setTests(list)
      setScoring(null)
      setApOpen(null)
      await syncProfile(list)
    } catch { /* updateRow가 이미 alert — 폼 유지 */ } finally { busyRef.current = false }
  }
  // "준비 중이에요" 켜기/끄기 (묻지 않고 바로)
  const togglePrep = async (k: TestKind) => {
    if (busyRef.current) return
    busyRef.current = true
    try {
      const mark = tests.find((x) => x.kind === k && isPrep(x))
      if (mark) {
        await deleteRow('test_scores', mark.id)
        setTests(tests.filter((x) => x.id !== mark.id))
      } else {
        const saved = await insertRow<TestScore>('test_scores', userId, { kind: k, taken_on: null, total: null, section_scores: null, subject: null })
        if (saved) { const list = sortTests([saved, ...tests]); setTests(list); await syncProfile(list) }
      }
    } catch { /* 이미 alert */ } finally { busyRef.current = false }
  }
  const remove = async (id: number) => {
    if (busyRef.current) return
    if (!confirm(t('이 기록을 삭제할까요?', 'Delete this entry?'))) return
    busyRef.current = true
    try {
      await deleteRow('test_scores', id)
      const list = tests.filter((t) => t.id !== id)
      setTests(list)
      await syncProfile(list) // 남은 기록 기준으로 밴드 다시 파생 (기록 없으면 기존 값 유지)
    } catch { /* deleteRow가 이미 alert */ } finally { busyRef.current = false }
  }

  const best = bestSat(tests)
  // 시민권·영주권자는 영어 시험이 대부분 필요 없어서 접어 둠 — 기록이 있거나 직접 펼치면 보임
  const engHidden = profile.applicant_status === 'domestic' && !showEng && !tests.some((x) => x.kind === 'toefl' || x.kind === 'ielts')
  const groups: TestKind[] = engHidden ? ['sat', 'act', 'ap'] : ['sat', 'act', 'toefl', 'ielts', 'ap']
  // 학업 탭의 AP 과목 중 시험 기록이 아직 없는 것 (지금 듣는 과목 먼저)
  const apPending = pendingApCourses(courses, tests, currentGrade(profile, courses))
  const selfAps = tests.filter(isSelfAp)
  // 들을 예정인 과목은 학업 탭의 '다음 학년 이후' 과목과 같은 기록 — 어느 쪽에서 적어도 양쪽에 나옴
  const futureGrades = profile.grad_year == null ? [] : [10, 11, 12].filter((g) => g > profileGrade(profile))
  // AP 칸에 보여줄 목록: 학업 탭의 AP 과목(시험 기록 없는 것) + 독학으로 추가한 과목 + 들을 예정인 과목
  const apItems: { name: string; note: string; selfId: number | null; nextId?: number }[] = [
    ...apPending.map((c) => ({ name: c.name, note: c.current ? t('지금 듣는 중', 'Taking now') : t(`${c.grade}학년에 들음 · 점수 없음`, `Taken in grade ${c.grade} · no score yet`), selfId: null })),
    ...selfAps.map((x) => ({ name: x.subject!, note: t('독학 (셀프 스터디)', 'Self-study'), selfId: x.id })),
    ...plannedApCourses(profile, courses, tests).map((c) => ({ name: c.name.trim(), note: t(`${c.grade}학년에 들을 예정`, `Planned for grade ${c.grade}`), selfId: null, nextId: c.id })),
  ]
  const addNextAp = async () => {
    const typed = (nextAp?.name ?? '').trim()
    if (!nextAp || !typed || busyRef.current) return
    const name = /^ap\b/i.test(typed) ? typed : `AP ${typed}`
    if (hasApCourse(courses, name)) { alert(t('이미 적어 둔 AP 과목이에요.', 'This AP course is already on your list.')); return }
    busyRef.current = true
    try {
      const saved = await insertRow<Course>('courses', userId, { grade: nextAp.grade, name, level: 'ap', letter_grade: null, percent: null, credits: 1 })
      if (saved) { setCourses([...courses, saved]); setNextAp(null) }
    } catch { /* insertRow가 이미 alert — 입력값 유지 */ } finally { busyRef.current = false }
  }
  const removeNextAp = async (id: number) => {
    if (busyRef.current || !confirm(t('들을 예정에서 뺄까요? 학업 탭에서도 같이 지워져요.', 'Remove this planned course? It will also be removed from Education.'))) return
    busyRef.current = true
    try {
      await deleteRow('courses', id)
      setCourses(courses.filter((c) => c.id !== id))
    } catch { /* deleteRow가 이미 alert */ } finally { busyRef.current = false }
  }
  const addSelfAp = async () => {
    const name = (selfName ?? '').trim()
    if (!name || busyRef.current) return
    busyRef.current = true
    try {
      const saved = await insertRow<TestScore>('test_scores', userId, { kind: 'ap', taken_on: null, total: null, section_scores: null, subject: name })
      if (saved) { setTests(sortTests([...tests, saved])); setSelfName(null) }
    } catch { /* insertRow가 이미 alert — 입력값 유지 */ } finally { busyRef.current = false }
  }

  return (
    <AppShell tab="testing" title={t('시험', 'Testing')}>
      <p className="mt-3 text-sm text-gray-500">
        {t('앞으로 볼 시험 날짜를 미리 적어 두고, 본 뒤에는 점수를 기록해요. 아직 날짜가 없으면 "준비 중이에요"만 눌러도 돼요. 점수가 생기면 리포트의 SAT 위치·밴드가 자동으로 바뀌어요.', 'Add upcoming test dates ahead of time, then record scores after. No date yet? Just tap “I’m preparing.” Once a score is recorded, the SAT position and band in your report update automatically.')}
      </p>

      {best && best.total !== null && (
        <div className="mt-4 rounded-xl border-2 border-blue-200 bg-blue-50 px-4 py-3">
          <p className="text-xs font-medium text-blue-600">{t('SAT 최고 총점 (회차 기준)', 'Best SAT total (single sitting)')}</p>
          <p className="text-2xl font-bold text-blue-900">{best.total}</p>
          <p className="text-xs text-blue-700">{t('리포트 밴드: ', 'Report band: ')}{satBandFromScore(Number(best.total))}{t(' · 학교별 제출 여부는 시험 정책 확인', ' · check each school’s test policy before submitting')}</p>
        </div>
      )}

      {groups.map((k) => {
        const rows = tests.filter((t) => t.kind === k && !isPrep(t) && !isSelfAp(t))
        const prep = tests.some((t) => t.kind === k && isPrep(t))
        const chip = 'inline-flex items-center gap-1 rounded-full border-2 px-3 py-1.5 text-[13px] font-semibold'
        return (
          <div key={k} className="mt-6">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-gray-900">{kindKo[k]}</h2>
              {prep && <span data-prep={k} className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800"><Hourglass size={11} strokeWidth={2.5} />{t('준비 중', 'Preparing')}</span>}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button onClick={() => void togglePrep(k)} aria-pressed={prep} className={`${chip} ${prep ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-gray-200 bg-white text-gray-700'}`}>
                {prep ? <Check size={14} strokeWidth={2.5} /> : <Hourglass size={14} strokeWidth={2} />}{t('준비 중이에요', 'I’m preparing')}
              </button>
              <button onClick={() => { setPlanning(planning === k ? null : k); setAdding(null) }} className={`${chip} border-gray-200 bg-white text-gray-700`}>
                <CalendarPlus size={14} strokeWidth={2} />{t('응시 예정일', 'Planned date')}
              </button>
              <button onClick={() => { setAdding(adding === k ? null : k); setPlanning(null) }} className={`${chip} border-blue-200 bg-blue-50 text-blue-700`}>{t('＋ 점수 기록', '＋ Add score')}</button>
            </div>
            {planning === k && <PlanForm kind={k} onSave={add} onCancel={() => setPlanning(null)} />}
            {adding === k && <ScoreForm kind={k} onSave={add} onCancel={() => setAdding(null)} />}
            {k === 'ap' && (
              <div data-ap-courses className="mt-3 rounded-xl border border-gray-200 bg-white px-3 py-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-gray-600"><BookOpen size={13} strokeWidth={2} />{t('준비하는 AP 과목', 'AP subjects you’re preparing')}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-gray-400">
                  {t('학업 탭에 적은 AP 과목이 여기에 나와요. 학교 수업 없이 혼자 공부하는 과목은 아래에서 따로 추가해요. 시험을 본 뒤 점수만 넣으면 돼요.', 'AP courses from your Education tab show up here. Add subjects you’re self-studying below. After the exam, just add the score.')}{' '}
                  <button onClick={() => navigate('/app/education')} className="font-semibold text-blue-600 underline">{t('학업 탭 열기', 'Open Education')}</button>
                </p>
                {apItems.length > 0 && (
                  <div className="mt-2 flex flex-col gap-1.5">
                    {apItems.map((c) => {
                      const save = (r: Omit<TestScore, 'id'>) => (c.selfId !== null ? fillScore(c.selfId, r) : add(r))
                      return (
                        <div key={`${c.selfId ?? c.nextId ?? 'c'}-${c.name}`} data-ap-course={c.name} data-self={c.selfId !== null ? '1' : undefined} data-next={c.nextId !== undefined ? '1' : undefined}>
                          <div className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-gray-900">{c.name}</p>
                              <p className="text-[11px] text-gray-500">{c.note}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button onClick={() => setApOpen(apOpen?.name === c.name && apOpen.mode === 'plan' ? null : { name: c.name, mode: 'plan' })} className="whitespace-nowrap rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold text-gray-700">{t('예정일', 'Date')}</button>
                              {c.nextId === undefined && <button onClick={() => setApOpen(apOpen?.name === c.name && apOpen.mode === 'score' ? null : { name: c.name, mode: 'score' })} className="whitespace-nowrap rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white">{t('점수 입력', 'Add score')}</button>}
                              {c.nextId !== undefined && <button onClick={() => void removeNextAp(c.nextId!)} aria-label={t(`${c.name} 예정에서 빼기`, `Remove planned ${c.name}`)} className="text-gray-300 active:text-red-500"><X size={16} strokeWidth={2} /></button>}
                              {c.selfId !== null && <button onClick={() => remove(c.selfId!)} aria-label={t(`${c.name} 삭제`, `Remove ${c.name}`)} className="text-gray-300 active:text-red-500"><X size={16} strokeWidth={2} /></button>}
                            </div>
                          </div>
                          {apOpen?.name === c.name && apOpen.mode === 'score' && <ScoreForm kind="ap" initialSubject={c.name} onSave={save} onCancel={() => setApOpen(null)} />}
                          {apOpen?.name === c.name && apOpen.mode === 'plan' && <PlanForm kind="ap" initialSubject={c.name} onSave={save} onCancel={() => setApOpen(null)} />}
                        </div>
                      )
                    })}
                  </div>
                )}
                {profile.grad_year == null && <GradeCard userId={userId} profile={profile} onProfileChange={onProfileChange} className="mt-2" why={t('고르면 앞으로 들을 AP 과목도 여기에 적을 수 있어요.', 'Pick one to list APs you plan to take later, too.')} />}
                {futureGrades.length > 0 && (nextAp === null ? (
                  <button data-next-add onClick={() => setNextAp({ name: '', grade: futureGrades[0] })} className="mt-2 w-full rounded-lg border border-dashed border-blue-300 bg-white px-3 py-2 text-xs font-semibold text-blue-700 active:bg-blue-50">{t('＋ 들을 예정인 AP 과목 추가', '＋ Add an AP course you plan to take')}</button>
                ) : (
                  <div data-next-form className="mt-2 rounded-lg border-2 border-blue-600 px-3 py-2.5">
                    <CourseNameInput
                      value={nextAp.name}
                      onChange={(name) => setNextAp({ ...nextAp, name })}
                      onPick={(name) => setNextAp({ ...nextAp, name })}
                      onEnter={() => void addNextAp()}
                      placeholder={t('예: AP Statistics', 'e.g. AP Statistics')}
                      className="w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                    <p className="mt-1.5 text-[11px] leading-relaxed text-gray-500">{t('학업 탭의 그 학년 과목에도 같이 적혀요. 들을 예정인 과목은 지금 점수에는 넣지 않아요.', 'It’s also added to that grade in Education. Planned courses don’t count toward your current score.')}</p>
                    <div className="mt-2 flex gap-1.5">
                      <select value={nextAp.grade} onChange={(e) => setNextAp({ ...nextAp, grade: Number(e.target.value) })} aria-label={t('들을 학년', 'Grade')} className="shrink-0 rounded-lg border-2 border-gray-200 bg-white px-2 py-1.5 text-sm focus:border-blue-600 focus:outline-none">
                        {futureGrades.map((g) => <option key={g} value={g}>{t(`${g}학년`, `Grade ${g}`)}</option>)}
                      </select>
                      <button onClick={() => void addNextAp()} disabled={!nextAp.name.trim()} className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:bg-gray-300">{t('추가', 'Add')}</button>
                      <button onClick={() => setNextAp(null)} className="shrink-0 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600">{t('취소', 'Cancel')}</button>
                    </div>
                  </div>
                ))}
                {selfName === null ? (
                  <button data-self-add onClick={() => setSelfName('')} className="mt-2 w-full rounded-lg border border-dashed border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 active:bg-gray-50">{t('＋ 독학(셀프 스터디) AP 과목 추가', '＋ Add a self-study AP subject')}</button>
                ) : (
                  <div data-self-form className="mt-2 flex gap-1.5">
                    <CourseNameInput
                      value={selfName}
                      onChange={setSelfName}
                      onPick={(name) => setSelfName(name)}
                      onEnter={() => void addSelfAp()}
                      placeholder={t('예: AP Psychology', 'e.g. AP Psychology')}
                      className="w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                    <button onClick={() => void addSelfAp()} disabled={!selfName.trim()} className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:bg-gray-300">{t('추가', 'Add')}</button>
                    <button onClick={() => setSelfName(null)} className="shrink-0 rounded-lg border border-gray-200 px-2.5 py-2 text-xs font-semibold text-gray-600">{t('취소', 'Cancel')}</button>
                  </div>
                )}
              </div>
            )}
            <div className="mt-2 flex flex-col gap-2">
              {rows.length === 0 && adding !== k && planning !== k && <p className="text-xs text-gray-400">{prep ? t('준비 중으로 표시했어요. 날짜가 정해지면 응시 예정일을 적어 두세요.', 'Marked as preparing. Add a planned date once you pick one.') : t('아직 없음', 'None yet')}</p>}
              {rows.map((ts) => {
                if (isPlanned(ts)) {
                  const d = daysUntil(ts.taken_on!)
                  if (scoring === ts.id) return <ScoreForm key={ts.id} kind={k} initialDate={ts.taken_on!} initialSubject={ts.subject ?? ''} onSave={(r) => fillScore(ts.id, r)} onCancel={() => setScoring(null)} />
                  return (
                    <div key={ts.id} data-planned={ts.id} className={`flex items-center justify-between gap-2 rounded-xl border-2 border-dashed px-4 py-3 ${d < 0 ? 'border-amber-300 bg-amber-50' : 'border-blue-200 bg-blue-50/50'}`}>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900">
                          {t('응시 예정', 'Planned')}{ts.kind === 'ap' && ts.subject ? ` · ${ts.subject}` : ''}
                          <span className={`ml-2 rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${d < 0 ? 'bg-amber-200 text-amber-900' : 'bg-blue-100 text-blue-700'}`}>{d > 0 ? `D-${d}` : d === 0 ? t('오늘', 'Today') : t('날짜 지남', 'Date passed')}</span>
                        </p>
                        <p className="text-xs text-gray-500">{ts.taken_on}{d < 0 ? t(' · 시험을 봤으면 점수를 적어 주세요', ' · taken it? add your score') : ''}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {d <= 0 && <button onClick={() => setScoring(ts.id)} className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white">{t('점수 입력', 'Add score')}</button>}
                        <button onClick={() => remove(ts.id)} aria-label={t('삭제', 'Delete')} className="text-gray-300 active:text-red-500"><X size={16} strokeWidth={2} /></button>
                      </div>
                    </div>
                  )
                }
                return (
                <div key={ts.id} className="flex items-center justify-between rounded-xl border-2 border-gray-200 bg-white px-4 py-3">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {ts.kind === 'ap' ? t(`${ts.subject ?? 'AP'} · ${ts.total ?? '-'}점`, `${ts.subject ?? 'AP'} · ${ts.total ?? '-'}`) : `${ts.total ?? '-'}`}
                      {ts.kind === 'sat' && ts.section_scores && (
                        <span className="ml-2 text-xs font-normal text-gray-500">
                          {t('영어', 'EBRW')} {ts.section_scores.ebrw ?? '-'} · {t('수학', 'Math')} {ts.section_scores.math ?? '-'}
                        </span>
                      )}
                      {ts.kind === 'act' && ts.section_scores && (
                        <span className="ml-2 text-xs font-normal text-gray-500">
                          {ACT_SECTIONS.filter((s) => ts.section_scores?.[s.key] != null)
                            .map((s) => `${t(s.ko, s.en)} ${ts.section_scores?.[s.key]}`)
                            .join(' · ')}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-400">{ts.taken_on ?? t('응시일 미입력', 'No test date')}</p>
                  </div>
                  <button onClick={() => remove(ts.id)} aria-label={t('삭제', 'Delete')} className="text-gray-300 active:text-red-500"><X size={16} strokeWidth={2} /></button>
                </div>
                )
              })}
            </div>
          </div>
        )
      })}
      {engHidden && (
        <button data-show-eng onClick={() => setShowEng(true)} className="mt-6 w-full rounded-xl border-2 border-dashed border-gray-200 px-4 py-3 text-left text-sm text-gray-600 active:bg-gray-50">
          <span className="font-semibold text-gray-800">{t('영어 시험(TOEFL·IELTS) 점수 적기', 'Add an English test (TOEFL / IELTS)')}</span>
          <span className="mt-0.5 block text-xs text-gray-400">{t('시민권·영주권자는 필요 없는 경우가 많아요. 다만 영어로 수업받은 기간을 기준으로 요구하는 학교도 있어요.', 'Citizens and permanent residents often don’t need one, but some colleges decide by how long you studied in English.')}</span>
        </button>
      )}
    </AppShell>
  )
}

// 응시 예정일 — 날짜만 고르면 끝 (AP는 과목도). 빠른 선택: 오늘부터 1~6개월 뒤
function PlanForm({ kind, onSave, onCancel, initialSubject = '' }: { kind: TestKind; onSave: (r: Omit<TestScore, 'id'>) => Promise<void>; onCancel: () => void; initialSubject?: string }) {
  const [date, setDate] = useState('')
  const [subject, setSubject] = useState(initialSubject)
  const [saving, setSaving] = useState(false)
  const field = 'mt-1 w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none'
  const label = 'text-xs font-medium text-gray-500'
  const valid = date !== '' && date >= today() && (kind !== 'ap' || subject.trim() !== '')
  const link = DATE_LINKS[kind]
  return (
    <div className="mt-2 rounded-xl border-2 border-blue-600 bg-white px-4 py-3">
      {kind === 'ap' && (
        <>
          <label className={label}>{t('과목', 'Subject')}</label>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={t('예: AP Calculus BC', 'e.g. AP Calculus BC')} className={field} />
        </>
      )}
      <label className={`${label} ${kind === 'ap' ? 'mt-2 block' : ''}`}>{t('시험 볼 날짜', 'Test date')}</label>
      <input type="date" value={date} min={today()} onChange={(e) => setDate(e.target.value)} className={field} aria-label={t('시험 볼 날짜', 'Test date')} />
      {link && (
        <a href={link} target="_blank" rel="noreferrer" className="mt-1.5 inline-block text-xs text-blue-600 underline">{t(`${kindKo[kind]} 공식 시험 일정 보기`, `See official ${kindKo[kind]} test dates`)}</a>
      )}
      <div className="mt-3 flex gap-2">
        <button
          disabled={!valid || saving}
          onClick={async () => {
            if (saving) return
            setSaving(true)
            try { await onSave({ kind, taken_on: date, total: null, section_scores: null, subject: kind === 'ap' ? subject.trim() : null }) } finally { setSaving(false) }
          }}
          className="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:bg-gray-300"
        >
          {saving ? t('저장 중…', 'Saving…') : t('예정일 저장', 'Save date')}
        </button>
        <button onClick={onCancel} className="rounded-xl border-2 border-gray-200 px-4 py-2.5 text-sm text-gray-600">{t('취소', 'Cancel')}</button>
      </div>
    </div>
  )
}

function ScoreForm({ kind, onSave, onCancel, initialDate = '', initialSubject = '' }: { kind: TestKind; onSave: (r: Omit<TestScore, 'id'>) => Promise<void>; onCancel: () => void; initialDate?: string; initialSubject?: string }) {
  const [date, setDate] = useState(initialDate)
  const [total, setTotal] = useState('')
  const [ebrw, setEbrw] = useState('')
  const [math, setMath] = useState('')
  const [subject, setSubject] = useState(initialSubject)
  const [act, setAct] = useState<Record<string, string>>({ english: '', math: '', reading: '', science: '' })
  const [saving, setSaving] = useState(false)
  const field = 'mt-1 w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none'
  const label = 'text-xs font-medium text-gray-500'
  const totalNum = total === '' ? null : Number(total)
  const ebrwNum = ebrw === '' ? null : Number(ebrw)
  const mathNum = math === '' ? null : Number(math)
  const sectionOk =
    (ebrwNum === null || (Number.isInteger(ebrwNum) && ebrwNum >= 200 && ebrwNum <= 800)) &&
    (mathNum === null || (Number.isInteger(mathNum) && mathNum >= 200 && mathNum <= 800)) &&
    // 영역 점수를 둘 다 적었으면 합계가 총점과 같아야 함
    (ebrwNum === null || mathNum === null || totalNum === null || ebrwNum + mathNum === totalNum)
  const actNums = Object.fromEntries(Object.entries(act).map(([k, v]) => [k, v === '' ? null : Number(v)])) as Record<string, number | null>
  const actSectionsOk = Object.values(actNums).every((v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 36))
  const valid =
    kind === 'sat' ? totalNum !== null && Number.isInteger(totalNum) && totalNum >= 400 && totalNum <= 1600 && sectionOk
    : kind === 'act' ? totalNum !== null && Number.isInteger(totalNum) && totalNum >= 1 && totalNum <= 36 && actSectionsOk
    : kind === 'toefl' ? totalNum !== null && Number.isInteger(totalNum) && totalNum >= 0 && totalNum <= 120
    : kind === 'ielts' ? totalNum !== null && totalNum >= 0 && totalNum <= 9 && Number.isInteger(totalNum * 2) // 0.5 단위
    : totalNum !== null && Number.isInteger(totalNum) && totalNum >= 1 && totalNum <= 5 && subject.trim() !== ''

  return (
    <div className="mt-2 rounded-xl border-2 border-blue-600 bg-white px-4 py-3">
      {kind === 'ap' && (
        <>
          <label className={label}>{t('과목', 'Subject')}</label>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={t('예: AP Calculus BC', 'e.g. AP Calculus BC')} className={field} />
        </>
      )}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <div>
          <label className={label}>{kind === 'ap' ? t('점수 (1~5)', 'Score (1–5)') : kind === 'act' ? t('컴포지트 (1~36)', 'Composite (1–36)') : t('총점', 'Total')}</label>
          <input type="number" inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} className={field}
            placeholder={kind === 'sat' ? '400~1600' : kind === 'act' ? '1~36' : kind === 'toefl' ? '0~120' : kind === 'ielts' ? '0~9' : '1~5'} />
        </div>
        <div>
          <label className={label}>{t('응시일', 'Test date')}</label>
          <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className={field} />
        </div>
      </div>
      {kind === 'sat' && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div><label className={label}>{t('영어 (EBRW)', 'EBRW')}</label><input type="number" inputMode="numeric" min={200} max={800} step={10} value={ebrw} onChange={(e) => setEbrw(e.target.value)} className={field} /></div>
          <div><label className={label}>{t('수학', 'Math')}</label><input type="number" inputMode="numeric" min={200} max={800} step={10} value={math} onChange={(e) => setMath(e.target.value)} className={field} /></div>
        </div>
      )}
      {kind === 'act' && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {ACT_SECTIONS.map((s) => (
            <div key={s.key}>
              <label className={label}>{t(s.ko, s.en)} <span className="font-normal text-gray-400">{t('(선택)', '(optional)')}</span></label>
              <input type="number" inputMode="numeric" min={1} max={36} value={act[s.key]}
                onChange={(e) => setAct((prev) => ({ ...prev, [s.key]: e.target.value }))} className={field} placeholder="1~36" />
            </div>
          ))}
        </div>
      )}
      {kind === 'act' && !actSectionsOk && (
        <p className="mt-1 text-xs text-red-600">{t('ACT 영역 점수는 1~36 정수예요.', 'ACT section scores must be whole numbers from 1 to 36.')}</p>
      )}
      {kind === 'sat' && total !== '' && !sectionOk && (
        <p className="mt-1 text-xs text-red-600">{t('영역 점수는 200~800, 두 영역 합이 총점과 같아야 해요.', 'Section scores must be 200–800 and add up to the total.')}</p>
      )}
      <div className="mt-3 flex gap-2">
        <button
          disabled={!valid || saving}
          onClick={async () => {
            if (saving) return
            setSaving(true)
            try {
              await onSave({
                kind, taken_on: date || null, total: totalNum,
                section_scores:
                  kind === 'sat' && (ebrwNum !== null || mathNum !== null)
                    ? { ...(ebrwNum !== null ? { ebrw: ebrwNum } : {}), ...(mathNum !== null ? { math: mathNum } : {}) }
                    : kind === 'act' && Object.values(actNums).some((v) => v !== null)
                      ? Object.fromEntries(Object.entries(actNums).filter(([, v]) => v !== null)) as Record<string, number>
                      : null,
                subject: kind === 'ap' ? subject.trim() : null,
              })
            } finally { setSaving(false) }
          }}
          className="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:bg-gray-300"
        >
          {saving ? t('저장 중…', 'Saving…') : t('저장', 'Save')}
        </button>
        <button onClick={onCancel} className="rounded-xl border-2 border-gray-200 px-4 py-2.5 text-sm text-gray-600">{t('취소', 'Cancel')}</button>
      </div>
    </div>
  )
}
