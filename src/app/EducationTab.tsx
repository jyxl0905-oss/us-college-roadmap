import { useEffect, useRef, useState } from 'react'
import { Calculator, Compass, Paperclip, FileText, ImageIcon, X } from 'lucide-react'
import { PhoneFold } from '../ui/PhoneFold'
import AppShell from './AppShell'
import { t } from '../i18n'
import { saveProfile, profileGrade, type ProfileRow } from '../lib/profile'
import { gpaBandLabels } from '../onboarding/labels'
import { insertRow, updateRow, deleteRow, loadAppRecords, courseLevelKo, type Course, type CourseLevel } from './appData'
import { supabase } from '../lib/supabase'
import { computeGpa, courseLetter, gpaToBand, LETTERS } from './gpa'
import { recommendCourses, subjectOf, rungOf, coursePosition } from '../lib/courseRecs'
import RigorTrendBox from './RigorTrendBox'
import CourseNameInput from './CourseNameInput'
import { currentGrade } from './apPending'
import { levelFromName } from '../lib/courseSuggest'
import MajorCourseRecs from './MajorCourseRecs'
import TargetReqsCheck from './TargetReqsCheck'
import TargetGpaBox from './TargetGpaBox'
import { isDemoUser } from '../demo/demoData'
import { ladders, ibMathLadder, subjectLabel, gradeGuide } from '../data/courseGuide'
import { navigate } from '../lib/router'
import GradeCard from '../account/GradeCard'

interface EducationTabProps {
  userId: string
  profile: ProfileRow
  onProfileChange: (p: ProfileRow) => void
}

const GRADES = [9, 10, 11, 12]

// F5 학업 — 프로필의 GPA·수학·AP 수강 편집 + 학년별 수강 과목 목록 (참고 표시, 점수 반영은 v2)
export default function EducationTab({ userId, profile, onProfileChange }: EducationTabProps) {
  const [courses, setCourses] = useState<Course[] | null>(null)
  const [courseHelp, setCourseHelp] = useState<'next' | 'trend' | 'reqs' | null>(() => (window.matchMedia('(max-width: 767px)').matches ? null : 'next')) // 폰은 접은 채로 시작 — 과목 목록이 먼저 보이게 // 수업 고르기 도움: 한 번에 하나만 보여 줌
  const [newCourse, setNewCourse] = useState<{ grade: number; name: string; level: CourseLevel }>({
    grade: Math.min(12, Math.max(9, profileGrade(profile))), name: '', level: 'regular',
  })
  const busyRef = useRef(false) // Enter 연타·더블탭 중복 추가 방지
  const [gradeDrafts, setGradeDrafts] = useState<Record<number, string>>({}) // 과목별 성적 입력창 임시값
  const [convOpen, setConvOpen] = useState(false)
  // 학년 섹션 접기 — 기본: 현재 학년만 펼침 (목록이 길어 스크롤 부담 완화)
  const myGrade = Math.min(12, Math.max(9, profileGrade(profile)))
  const [openGrades, setOpenGrades] = useState<Set<number>>(() => new Set([myGrade]))
  const toggleGrade = (g: number) => setOpenGrades((prev) => { const n = new Set(prev); if (n.has(g)) n.delete(g); else n.add(g); return n })

  useEffect(() => {
    loadAppRecords(userId).then((r) => setCourses(r.courses)).catch(() => { /* 전역 안내 띠가 표시함 */ })
  }, [userId])

  const patchProfile = async (patch: Partial<ProfileRow>) => {
    const next = { ...profile, ...patch }
    try {
      await saveProfile(userId, next)
      onProfileChange(next)
    } catch (e) {
      alert(t(`저장에 실패했어요. 네트워크를 확인하고 다시 시도해 주세요.\n(${(e as Error).message})`, `Save failed. Check your connection and try again.\n(${(e as Error).message})`))
    }
  }

  const addCourse = async () => {
    const name = newCourse.name.trim()
    if (!name || !courses || busyRef.current) return
    const level = newCourse.level === 'regular' ? (levelFromName(name) ?? 'regular') : newCourse.level // 'AP Biology'처럼 직접 쳐도 AP로 저장
    busyRef.current = true
    try {
      const row = await insertRow<Course>('courses', userId, { ...newCourse, name, level, letter_grade: null, percent: null, credits: 1 })
      if (row) {
        setCourses([...courses, row])
        setOpenGrades((prev) => new Set(prev).add(row.grade)) // 접혀 있던 학년에 추가해도 바로 보이게
      }
      setNewCourse({ ...newCourse, name: '' })
    } catch { /* insertRow가 이미 alert — 입력값 유지 */ } finally { busyRef.current = false }
  }
  // 성적 입력: 'A-' 같은 레터 또는 '95' 같은 % 를 한 입력창에서 받음
  const saveGrade = async (c: Course, raw: string) => {
    const v = raw.trim().toUpperCase()
    let patch: Partial<Course>
    if (v === '') patch = { letter_grade: null, percent: null }
    else if (LETTERS.includes(v)) patch = { letter_grade: v, percent: null }
    else if (/^\d{1,3}$/.test(v) && Number(v) <= 100) patch = { letter_grade: null, percent: Number(v) }
    else {
      alert(t('성적은 A+~F 레터 또는 0~100 숫자로 적어 주세요. (예: A-, 95)', 'Enter a letter grade (A+–F) or a number 0–100 (e.g. A-, 95).'))
      setGradeDrafts((d) => { const n = { ...d }; delete n[c.id]; return n })
      return
    }
    try {
      await updateRow<Course>('courses', c.id, patch)
      setCourses((list) => (list ?? []).map((x) => (x.id === c.id ? { ...x, ...patch } : x)))
    } catch { /* updateRow가 이미 alert */ }
    setGradeDrafts((d) => { const n = { ...d }; delete n[c.id]; return n })
  }

  // 이미 적은 과목의 수준(일반·Honors·AP·IB)을 바로 바꿈
  const saveLevel = async (c: Course, level: CourseLevel) => {
    if (level === c.level) return
    try {
      await updateRow<Course>('courses', c.id, { level })
      setCourses((list) => (list ?? []).map((x) => (x.id === c.id ? { ...x, level } : x)))
    } catch { /* updateRow가 이미 alert */ }
  }

  const removeCourse = async (id: number) => {
    try {
      await deleteRow('courses', id)
      setCourses((courses ?? []).filter((c) => c.id !== id))
    } catch { /* deleteRow가 이미 alert */ }
  }

  const field = 'mt-1 w-full rounded-lg border-2 border-gray-200 bg-white px-3 py-2.5 text-sm focus:border-blue-600 focus:outline-none'
  // 지금보다 높은 학년에 적은 과목 = 들을 예정 (졸업연도를 모르면 구분하지 않음)
  const isFuture = (g: number) => profile.grad_year != null && g > myGrade
  const apCount = (courses ?? []).filter((c) => c.level === 'ap').length
  const apNext = (courses ?? []).filter((c) => c.level === 'ap' && isFuture(c.grade)).length

  return (
    <AppShell tab="education" title={t('학업', 'Education')} wide>
      <p className="mt-3 text-sm text-gray-500">{t('학년별로 들은 과목과 성적을 적어 두세요. GPA가 자동으로 계산되고, 많이 적을수록 정확해져요.', 'Log the courses and grades for each year. Your GPA is calculated automatically, and it gets more accurate the more you add.')}</p>

      {/* 지금 학년 — 설문에서 잘못 골랐거나 학년이 바뀌었으면 여기서 바로 고침 */}
      <GradeCard
        userId={userId} profile={profile} onProfileChange={onProfileChange} className="mt-3"
        why={t('고르면 이번 학년 과목과 다음 학년 추천이 맞춰져요.', 'Sets which courses count as this year and what we suggest next.')}
        onSaved={(g) => { const n = Math.max(9, g); setNewCourse((c) => ({ ...c, grade: n })); setOpenGrades((prev) => new Set(prev).add(n)) }}
      />

      <div className="lg:grid lg:grid-cols-5 lg:items-start lg:gap-6">
      <div className="lg:col-span-2 lg:sticky lg:top-16">
      {/* GPA 자동 계산 — 과목 성적 기반 (표준 4.0 산식, 산식 공개) */}
      {courses && (() => {
        const total = computeGpa(courses)
        if (!total) return (
          <div className="mt-4 rounded-xl border-2 border-dashed border-gray-300 bg-white px-4 py-3 text-sm text-gray-500">
            <Calculator size={14} strokeWidth={2} className="mr-1 inline -mt-0.5" />{t('아래 과목에 성적(A-, 95 등)을 적으면 학년별·누적 GPA를 자동 계산해 드려요.', 'Add grades to your courses below (A-, 95…) and we’ll compute your GPA by year and overall.')}
          </div>
        )
        const suggested = gpaToBand(total.unweighted)
        const bandMismatch = profile.gpa_band && profile.gpa_band !== 'none' && profile.gpa_band !== 'ninth' && profile.gpa_band !== suggested
        const noBand = !profile.gpa_band || profile.gpa_band === 'none' || profile.gpa_band === 'ninth'
        return (
          <div className="mt-4 rounded-xl border-2 border-blue-200 bg-blue-50/60 px-4 py-4">
            <div className="flex items-baseline justify-between">
              <p className="flex items-center gap-1.5 font-semibold text-gray-900"><Calculator size={17} strokeWidth={2} />{t('내 GPA (자동 계산)', 'My GPA (auto-calculated)')}</p>
              <span className="text-[11px] text-gray-400">{t(`성적 입력 ${total.gradedCredits}과목 기준`, `Based on ${total.gradedCredits} graded courses`)}</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg bg-white px-3 py-2.5">
                <p className="text-[11px] text-gray-400">Unweighted (4.0)</p>
                <p className="text-xl font-bold text-gray-900">{total.unweighted.toFixed(2)}</p>
              </div>
              <div className="rounded-lg bg-white px-3 py-2.5">
                <p className="text-[11px] text-gray-400">Weighted (AP·IB +1 / Honors +0.5)</p>
                <p className="text-xl font-bold text-gray-900">{total.weighted.toFixed(2)}</p>
              </div>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-gray-400">
              {t('College Board 표준 기준으로 계산한 참고치예요. 학교마다 산정 기준이 달라서 학교 성적표의 GPA와 다를 수 있어요.', 'A reference computed on the College Board standard scale. Schools calculate GPA differently, so this may differ from your school transcript.')}
            </p>
            <div className="mt-2 flex flex-col gap-1">
              {GRADES.map((g) => {
                const r = computeGpa(courses.filter((c) => c.grade === g))
                if (!r) return null
                return (
                  <p key={g} className="flex justify-between text-xs text-gray-600">
                    <span>{t(`${g}학년`, `Grade ${g}`)}</span>
                    <span>UW {r.unweighted.toFixed(2)} · W {r.weighted.toFixed(2)}</span>
                  </p>
                )
              })}
            </div>
            {(bandMismatch || noBand) && (
              <button
                onClick={() => patchProfile({ gpa_band: suggested })}
                className="mt-3 w-full rounded-lg border-2 border-blue-300 bg-white px-3 py-2 text-xs font-semibold text-blue-700 active:bg-blue-50"
              >
                {t(`프로필 GPA 밴드를 '${gpaBandLabels[suggested as keyof typeof gpaBandLabels]}'로 업데이트 (리포트에 반영)`, `Update profile GPA band to '${gpaBandLabels[suggested as keyof typeof gpaBandLabels]}' (used in your report)`)}
              </button>
            )}
            <button onClick={() => setConvOpen((v) => !v)} className="mt-2 text-[11px] text-gray-400 underline">
              {convOpen ? t('산식 접기 ▴', 'Hide formula ▴') : t('산식 보기 — 어떻게 계산하나요? ▾', 'How is this calculated? ▾')}
            </button>
            {convOpen && (
              <div className="mt-1.5 rounded-lg bg-white px-3 py-2.5 text-[11px] leading-relaxed text-gray-500">
                <p>{t('미국 대학·College Board에서 통용되는 표준 산식이에요. 참고치이며, 대학마다 재계산 방식이 다를 수 있어요.', 'The standard scale used by US colleges and the College Board. A reference — colleges may recalculate differently.')}</p>
                <p className="mt-1">A/A+ 4.0 · A- 3.7 · B+ 3.3 · B 3.0 · B- 2.7 · C+ 2.3 · C 2.0 · C- 1.7 · D+ 1.3 · D 1.0 · F 0</p>
                <p className="mt-1">% → {t('레터', 'letter')}: 97+ A+ · 93–96 A · 90–92 A- · 87–89 B+ · 83–86 B · 80–82 B- · 77–79 C+ · 73–76 C · 70–72 C- · 67–69 D+ · 65–66 D</p>
                <p className="mt-1">Weighted: AP·IB +1.0, Honors +0.5 ({t('F는 가산 없음', 'no bonus on an F')})</p>
              </div>
            )}
          </div>
        )
      })()}
      {courses && courses.length > 0 && <TargetGpaBox courses={courses} profile={profile} />}

      {/* % → 레터 기준 (College Board 표준) — 성적 입력칸 옆에서 바로 참고. 폰에서는 접어 둠 */}
      <PhoneFold className="mt-2" title={t('점수 → 레터 기준표', 'Score → letter scale')}>
      <div className="overflow-x-auto rounded-lg bg-gray-100 px-3 py-2">
        <p className="text-[11px] font-medium text-gray-500">{t('점수 → 레터 기준 (College Board 표준)', 'Score → letter scale (College Board standard)')}</p>
        <p className="text-[11px] text-gray-400">{t('가장 널리 쓰이는 일반 기준이에요 — 학교마다 기준이 달라 결과가 다를 수 있어요.', 'The most widely used general scale — your school’s scale may differ.')}</p>
        <p className="mt-1 whitespace-nowrap text-[11px] leading-relaxed text-gray-500">
          97+ <b className="text-gray-700">A+</b> · 93 <b className="text-gray-700">A</b> · 90 <b className="text-gray-700">A-</b> · 87 <b className="text-gray-700">B+</b> · 83 <b className="text-gray-700">B</b> · 80 <b className="text-gray-700">B-</b> · 77 <b className="text-gray-700">C+</b> · 73 <b className="text-gray-700">C</b> · 70 <b className="text-gray-700">C-</b> · 67 <b className="text-gray-700">D+</b> · 65 <b className="text-gray-700">D</b> · &lt;65 <b className="text-gray-700">F</b>
        </p>
        <p className="mt-0.5 whitespace-nowrap text-[11px] text-gray-400">
          {t('환산점', 'Points')}: A+/A 4.0 · A- 3.7 · B+ 3.3 · B 3.0 · B- 2.7 · C+ 2.3 · C 2.0 · C- 1.7 · D+ 1.3 · D 1.0 · F 0
        </p>
      </div>
      </PhoneFold>
      </div>{/* /왼쪽 열 */}

      <div className="lg:col-span-3">
      {/* 수강 과목 */}
      <div className="mt-6 flex items-baseline justify-between lg:mt-4">
        <h2 className="font-semibold text-gray-900">{t('수강 과목', 'Courses')}</h2>
        <span className="text-xs text-gray-400">{courses ? t(`${courses.length}개 · AP ${apCount}${apNext ? ` (들을 예정 ${apNext})` : ''}`, `${courses.length} · AP ${apCount}${apNext ? ` (${apNext} planned)` : ''}`) : ''}</span>
      </div>
      <p className="mt-0.5 text-xs text-gray-400">{t('학년별로 적어두면 12학년에 성적표 확인·리거 점검이 쉬워요.', 'Listing courses by grade makes transcript and rigor checks easy in 12th grade.')}{profile.grad_year != null && myGrade < 12 && <> {t('앞으로 들을 과목(AP 포함)도 그 학년을 골라 미리 적을 수 있어요.', 'You can also add courses you plan to take (APs included) by choosing that grade.')}</>}</p>

      {/* 수업 고르기 도움 — 다음 학년 추천 / 난이도 추이 / 목표 학교 요건을 한 자리에서 하나씩 (예전엔 상자 세 개가 따로 쌓여 있었음) */}
      {courses && courses.length > 0 && (
        <div data-course-help className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-gray-200/70 p-1" role="tablist">
          {([['next', t('다음 학년 추천', 'Next year')], ['trend', t('난이도 추이', 'Rigor trend')], ['reqs', t('목표 학교 요건', 'School reqs')]] as ['next' | 'trend' | 'reqs', string][]).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={courseHelp === k} data-course-help-tab={k} onClick={() => setCourseHelp(courseHelp === k ? null : k)} className={`rounded-lg px-1.5 py-1.5 text-[12.5px] font-semibold ${courseHelp === k ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}>{label}</button>
          ))}
        </div>
      )}
      {courses && (courses.length === 0 || courseHelp === 'next') && (() => {
        const recs = recommendCourses(courses, myGrade, profile.major_primary)
        return (
          <div className="mt-2 rounded-xl border-2 border-amber-200 bg-amber-50/60 px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-900"><Compass size={15} strokeWidth={2} />{t(`${Math.min(12, myGrade + 1)}학년 수강 추천`, `Suggestions for grade ${Math.min(12, myGrade + 1)}`)}</p>
            {courses.some((c) => c.grade === myGrade) && (() => {
              const pos = coursePosition(courses, myGrade, (sb, g) => gradeGuide[sb][g as 9 | 10 | 11 | 12])
              return (
                <p className="mt-1.5 flex flex-wrap gap-1">
                  <span className="text-[11px] text-gray-500">{t(`${myGrade}학년 내 위치:`, `Grade ${myGrade} position:`)}</span>
                  {pos.map((p) => (
                    <span key={p.subject} title={t(p.reason_ko, p.reason_en)} className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold ${p.status !== 'ok' ? 'bg-white text-gray-400' : p.tier === 2 ? 'bg-emerald-100 text-emerald-800' : p.tier === 1 ? 'bg-blue-100 text-blue-800' : 'bg-white text-amber-800'}`}>
                      {t(subjectLabel[p.subject].ko, subjectLabel[p.subject].en)} {p.status === 'none' ? '—' : p.status === 'unrecognized' ? '?' : p.merged ? t('심화·최상위', 'Adv·Top') : [t('일반', 'Std'), t('심화', 'Adv'), t('최상위', 'Top')][p.tier ?? 0]}
                    </span>
                  ))}
                </p>
              )
            })()}
            {courses.length === 0 ? (
              <p className="mt-1 text-xs text-gray-600">{t('아래에 지금까지 들은 과목을 적으면, 다음 학년에 어떤 과목을 올리면 좋을지 추천해 드려요.', 'Add the courses you’ve taken below and we’ll suggest what to step up next year.')}</p>
            ) : myGrade >= 12 ? (
              <p className="mt-1 text-xs text-gray-600">{t('12학년은 지금 듣는 과목의 성적 유지가 가장 중요해요.', 'In 12th grade, keeping your current grades up matters most.')}</p>
            ) : recs.length === 0 ? (
              <p className="mt-1 text-xs text-gray-600">{t('지금 기록으로는 추가로 올릴 과목이 보이지 않아요 — 현재 흐름을 유지하세요.', 'Nothing to step up based on your current record — keep the momentum.')}</p>
            ) : (
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {recs.map((r, i) => (
                  <li key={i} className="text-sm leading-relaxed text-gray-800">
                    {i + 1}. {t(r.ko, r.en)}
                    {r.url && <a href={r.url} target="_blank" rel="noreferrer" className="ml-1 text-[11px] text-blue-600 underline">{t('근거 ↗', 'Source ↗')}</a>}
                  </li>
                ))}
              </ul>
            )}
            {courses.length > 0 && (
              <div className="mt-3 border-t border-amber-200 pt-3">
                <MajorCourseRecs courses={courses} grade={myGrade} major={profile.major_primary} />
              </div>
            )}
            <p className="mt-2 text-[11px] text-gray-500">{t('학교에 개설된 과목 안에서, 성적 유지가 먼저예요.', 'Within your school’s offerings — keeping grades up comes first.')}</p>
            <button onClick={() => navigate('/guide/courses')} className="mt-1.5 text-xs font-medium text-blue-600 underline">{t('학년별 수업 난이도 가이드 보기 →', 'See the course rigor guide by grade →')}</button>
          </div>
        )
      })()}
      {courses && courses.length > 0 && courseHelp === 'trend' && <div className="mt-2"><RigorTrendBox courses={courses} grade={myGrade} /></div>}
      {courses && courses.length > 0 && courseHelp === 'reqs' && <div className="mt-2"><TargetReqsCheck courses={courses} grade={currentGrade(profile, courses)} profile={profile} /></div>}


      <div className="mt-3 rounded-xl border-2 border-gray-200 bg-white px-4 py-3">
        <div className="grid grid-cols-[64px_1fr_88px] gap-2">
          <select value={newCourse.grade} onChange={(e) => setNewCourse({ ...newCourse, grade: Number(e.target.value) })} className={field}>
            {GRADES.map((g) => <option key={g} value={g}>{t(`${g}학년`, `Grade ${g}`)}</option>)}
          </select>
          <CourseNameInput
            value={newCourse.name}
            onChange={(name) => setNewCourse({ ...newCourse, name })}
            onPick={(name, level) => setNewCourse({ ...newCourse, name, level: level ?? (newCourse.level === 'ap' || newCourse.level === 'ib' ? 'regular' : newCourse.level) })}
            onEnter={() => void addCourse()}
            placeholder={t('과목명 (예: cal bc, chem)', 'Course name (e.g. cal bc, chem)')}
            className={`${field} w-full`}
          />
          <select value={newCourse.level} onChange={(e) => setNewCourse({ ...newCourse, level: e.target.value as CourseLevel })} className={field}>
            {(Object.keys(courseLevelKo) as CourseLevel[]).map((l) => <option key={l} value={l}>{courseLevelKo[l]}</option>)}
          </select>
        </div>
        <button onClick={addCourse} disabled={!newCourse.name.trim()} className="mt-2 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:bg-gray-300">
          {t('추가', 'Add')}
        </button>
      </div>

      {courses && courses.length > 0 && <p className="mt-3 px-1 text-[11px] text-gray-500">{t('과목 이름 옆의 칸(일반·Honors·AP·IB)을 누르면 수준을 바로 바꿀 수 있어요.', 'Tap the box next to a course name (Regular · Honors · AP · IB) to change its level.')}</p>}
      <p className="mt-1.5 px-1 text-[11px] text-gray-500">
        {t('학교 수업 없이 혼자 공부하는 AP(셀프 스터디)는 성적이 없으니 시험 탭에서 따로 추가해요.', 'Self-studying an AP without a class? It has no course grade, so add it in the Testing tab.')}{' '}
        <button onClick={() => navigate('/app/testing')} className="font-semibold text-blue-600 underline">{t('시험 탭에서 추가', 'Add in Testing')}</button>
      </p>

      {courses && GRADES.map((g) => {
        const list = courses.filter((c) => c.grade === g)
        const gOpen = openGrades.has(g)
        const gGpa = computeGpa(list)
        return (
          <div key={g} className="mt-3 rounded-xl border-2 border-gray-200 bg-white px-3 py-2.5">
            <button onClick={() => toggleGrade(g)} className="flex w-full items-center justify-between text-left">
              <span className="text-sm font-semibold text-gray-700">
                {t(`${g}학년`, `Grade ${g}`)}
                {isFuture(g) && <span data-future={g} className="ml-1.5 rounded-full bg-blue-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-blue-700">{t('들을 예정', 'Planned')}</span>}
                <span className="ml-2 text-[11px] font-normal text-gray-400">{t(`과목 ${list.length}`, `${list.length} courses`)}{gGpa ? ` · UW ${gGpa.unweighted.toFixed(2)}` : ''}</span>
              </span>
              <span className="text-gray-300">{gOpen ? '▴' : '▾'}</span>
            </button>
            {gOpen && (<>
            {list.length === 0 && <p className="mt-1 text-[11px] text-gray-300">{t('아직 과목이 없어요', 'No courses yet')}</p>}
            <div className="mt-1.5 flex flex-col gap-1.5">
              {list.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg border-2 border-gray-200 bg-white px-3 py-2 text-sm">
                  <span className="min-w-0 break-words text-gray-900">
                    {c.name}
                    <select
                      data-level={c.id}
                      value={c.level}
                      onChange={(e) => void saveLevel(c, e.target.value as CourseLevel)}
                      aria-label={t(`${c.name} 수준 바꾸기`, `Change level of ${c.name}`)}
                      className={`ml-2 cursor-pointer rounded-full border px-1.5 py-0.5 align-middle text-[11px] font-medium focus:border-blue-600 focus:outline-none ${c.level === 'regular' ? 'border-gray-200 bg-white text-gray-500' : 'border-blue-200 bg-blue-50 text-blue-700'}`}
                    >
                      {(['regular', 'honors', 'ap', 'ib'] as const).map((lv) => <option key={lv} value={lv}>{courseLevelKo[lv]}</option>)}
                    </select>
                    {(() => {
                      // 추천·위치 분석에 어떻게 인식됐는지 (과목명이 달라 못 알아보면 바로 고칠 수 있게)
                      const sub = subjectOf(c)
                      const r = sub ? rungOf(sub, c) : -1
                      const ibMath = sub === 'math' && c.level === 'ib' ? [...ibMathLadder].reverse().find((x) => x.match.test(c.name)) : undefined
                      const stats = sub === 'math' && /statistic|통계/i.test(c.name)
                      const levelBased = sub === 'science' || sub === 'social' || sub === 'english' // 이 과목들은 레벨(Honors·AP)로 분석
                      const warn = (sub === 'math' || sub === 'language') && r < 0 && !ibMath && !stats
                      const txt = !sub ? t('기타 과목 · 추천엔 안 쓰여요', 'Elective · not used for suggestions')
                        : ibMath ? `${t(subjectLabel[sub].ko, subjectLabel[sub].en)} · IB ${ibMath.name}`
                        : stats ? t('수학 · 통계 (미적분 단계와 별개 과목)', 'Math · Statistics (separate from the calculus track)')
                        : r >= 0 ? `${t(subjectLabel[sub].ko, subjectLabel[sub].en)} · ${ladders[sub][r].name}`
                        : levelBased ? `${t(subjectLabel[sub].ko, subjectLabel[sub].en)} · ${courseLevelKo[c.level]}`
                        : t(`${subjectLabel[sub].ko} · 단계 미인식 (예: AP Calculus BC처럼 적어 주세요)`, `${subjectLabel[sub].en} · level not recognized (use names like AP Calculus BC)`)
                      return <span className={`mt-0.5 block text-[10.5px] ${warn ? 'text-amber-700' : 'text-gray-400'}`}>{txt}</span>
                    })()}
                  </span>
                  <span className="ml-2 flex shrink-0 items-center gap-1.5">
                    <input
                      value={gradeDrafts[c.id] ?? (c.letter_grade ?? (c.percent !== null ? String(c.percent) : ''))}
                      onChange={(e) => setGradeDrafts((d) => ({ ...d, [c.id]: e.target.value }))}
                      onBlur={(e) => { if ((gradeDrafts[c.id] ?? null) !== null) void saveGrade(c, e.target.value) }}
                      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
                      placeholder={t('성적', 'Grade')}
                      aria-label={t(`${c.name} 성적`, `${c.name} grade`)}
                      className="w-14 rounded-md border-2 border-gray-200 px-1.5 py-1 text-center text-xs focus:border-blue-600 focus:outline-none"
                    />
                    {courseLetter(c) && c.percent !== null && (
                      <span className="text-[10px] text-gray-400">={courseLetter(c)}</span>
                    )}
                    <button onClick={() => removeCourse(c.id)} aria-label={t('삭제', 'Delete')} className="text-gray-300 active:text-red-500"><X size={16} strokeWidth={2} /></button>
                  </span>
                </div>
              ))}
            </div>
            <RecordsVault userId={userId} grade={g} />
            </>)}
          </div>
        )
      })}
      </div>{/* /오른쪽 열 */}
      </div>{/* /그리드 */}
    </AppShell>
  )
}

// ─── 성적표 보관함 — 학년별 성적표·증빙 사진/PDF 보관 (본인만 접근, 사진은 자동 압축) ───
const VAULT_MAX_PER_GRADE = 6
const VAULT_MAX_BYTES = 5 * 1024 * 1024

async function compressImage(file: File): Promise<Blob> {
  // 긴 변 1600px JPEG로 축소 — 무료 저장소(1GB) 보호. 실패 시 원본 사용
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
    if (scale === 1 && file.size < 700 * 1024) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.85))
    return blob && blob.size < file.size ? blob : file
  } catch {
    return file
  }
}

function RecordsVault({ userId, grade }: { userId: string; grade: number }) {
  const [open, setOpen] = useState(false)
  const [files, setFiles] = useState<{ name: string; size: number }[] | null>(null)
  const [busy, setBusy] = useState(false)
  const prefix = `${userId}/${grade}`

  const load = async () => {
    if (!supabase) return
    const { data } = await supabase.storage.from('records').list(prefix, { limit: 30, sortBy: { column: 'created_at', order: 'desc' } })
    setFiles((data ?? []).filter((f) => f.name && !f.name.startsWith('.')).map((f) => ({ name: f.name, size: (f.metadata as { size?: number } | null)?.size ?? 0 })))
  }
  const toggle = () => {
    const next = !open
    setOpen(next)
    if (next && files === null) void load()
  }

  const upload = async (file: File) => {
    if (!supabase || busy) return
    if (isDemoUser(userId)) { alert(t('체험 모드에서는 파일을 올릴 수 없어요.', 'File upload is off in demo mode.')); return }
    if ((files?.length ?? 0) >= VAULT_MAX_PER_GRADE) {
      alert(t(`학년당 ${VAULT_MAX_PER_GRADE}개까지 보관할 수 있어요. 안 쓰는 파일을 지우고 올려 주세요.`, `Up to ${VAULT_MAX_PER_GRADE} files per grade. Delete one you no longer need first.`))
      return
    }
    setBusy(true)
    try {
      const isImage = file.type.startsWith('image/')
      const blob = isImage ? await compressImage(file) : file
      if (blob.size > VAULT_MAX_BYTES) {
        alert(t('파일이 5MB를 넘어요 — PDF는 페이지를 줄이거나 사진으로 찍어 올려 주세요.', 'File is over 5MB — reduce the PDF or upload a photo instead.'))
        return
      }
      const safe = file.name.replace(/[^A-Za-z0-9._-]/g, '_').slice(-60)
      const path = `${prefix}/${Date.now()}-${isImage ? safe.replace(/\.[^.]+$/, '') + '.jpg' : safe}`
      const { error } = await supabase.storage.from('records').upload(path, blob, { contentType: isImage ? 'image/jpeg' : file.type })
      if (error) {
        alert(t(`업로드에 실패했어요. 네트워크를 확인해 주세요.\n(${error.message})`, `Upload failed. Check your connection.\n(${error.message})`))
        return
      }
      await load()
    } finally {
      setBusy(false)
    }
  }

  const view = async (name: string) => {
    if (!supabase) return
    const { data } = await supabase.storage.from('records').createSignedUrl(`${prefix}/${name}`, 300)
    if (data?.signedUrl) window.open(data.signedUrl, '_blank', 'noopener')
  }
  const del = async (name: string) => {
    if (!supabase) return
    if (!confirm(t('이 파일을 삭제할까요? 되돌릴 수 없어요.', 'Delete this file? This cannot be undone.'))) return
    const { error } = await supabase.storage.from('records').remove([`${prefix}/${name}`])
    if (!error) setFiles((f) => (f ?? []).filter((x) => x.name !== name))
  }

  const displayName = (name: string) => name.replace(/^\d{10,}-/, '')

  return (
    <div className="mt-2">
      <button onClick={toggle} className="text-xs text-gray-400 underline">
        <Paperclip size={12} strokeWidth={2} className="mr-1 inline -mt-0.5" />{t('성적표·증빙 보관함', 'Report cards & documents')} {files ? `(${files.length})` : ''} {open ? '▴' : '▾'}
      </button>
      {open && (
        <div className="mt-1.5 rounded-lg border-2 border-dashed border-gray-200 bg-white px-3 py-2.5">
          <p className="text-[11px] text-gray-400">
            {t('이 학년의 성적표·수상장을 사진이나 PDF로 보관해 두세요 — 12학년에 원서 쓸 때 바로 꺼내 봐요. 본인만 볼 수 있어요.', 'Keep this year’s report cards and certificates as photos or PDFs — ready when you apply senior year. Only you can see them.')}
          </p>
          {files === null ? (
            <p className="mt-2 text-xs text-gray-400">{t('불러오는 중…', 'Loading…')}</p>
          ) : (
            <>
              {files.length > 0 && (
                <div className="mt-2 flex flex-col gap-1">
                  {files.map((f) => (
                    <div key={f.name} className="flex items-center justify-between gap-2 text-xs">
                      <button onClick={() => void view(f.name)} className="min-w-0 truncate text-left text-blue-600 underline">
                        {f.name.endsWith('.pdf') ? <FileText size={12} strokeWidth={2} className="mr-1 inline -mt-0.5" /> : <ImageIcon size={12} strokeWidth={2} className="mr-1 inline -mt-0.5" />}{displayName(f.name)}
                      </button>
                      <span className="flex shrink-0 items-center gap-2 text-gray-400">
                        {f.size > 0 && <span>{(f.size / 1024 / 1024).toFixed(1)}MB</span>}
                        <button onClick={() => void del(f.name)} aria-label={t('삭제', 'Delete')} className="text-gray-300 active:text-red-500"><X size={16} strokeWidth={2} /></button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <label className={`mt-2 block w-full cursor-pointer rounded-lg border-2 border-gray-200 px-3 py-2 text-center text-xs font-semibold ${busy ? 'text-gray-300' : 'text-gray-600 active:bg-gray-50'}`}>
                {busy ? t('올리는 중…', 'Uploading…') : t('＋ 사진·PDF 올리기', '＋ Upload photo / PDF')}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  disabled={busy}
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(f) }}
                />
              </label>
            </>
          )}
        </div>
      )}
    </div>
  )
}
