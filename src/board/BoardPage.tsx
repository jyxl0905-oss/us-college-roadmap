import { PageSkeleton } from '../ui/Skeleton'
import { isDemoUser, demoStore, demoId } from '../demo/demoData'
import { loadSchools } from '../lib/schoolsCache'
import { Target, AlertTriangle, X, ExternalLink, ChevronDown, Receipt } from 'lucide-react'
import { tierSchoolsQuery } from '../lib/tierSchools'
import { useEffect, useState } from 'react'
import type { School } from '../lib/types'
import { supabase } from '../lib/supabase'
import { navigate, slugify } from '../lib/router'
import { logEvent } from '../lib/analytics'
import type { ProfileRow } from '../lib/profile'
import { timingSortKey } from '../deadlines/DeadlinesPage'
import SchoolLogo from '../browse/SchoolLogo'
import AppShell from '../app/AppShell'
import BoardTable from './BoardTable'
import PolicyTable from './PolicyTable'
import PolicyBlock from '../browse/PolicyBlock'
import AppFeeCalculator from '../report/AppFeeCalculator'
import { prepItems, loadPrepCtx, PREP_PREFIX, type PrepCtx, type PrepItem } from '../report/PrepChecklist'
import { t, localizeRows } from '../i18n'
import { loadAppRecords, type AppRecords } from '../app/appData'
import { profileGrade } from '../lib/profile'
import { currentSeason } from '../lib/academics'
import {
  boardWarnings, offeredRounds, roundTiming, roundLabels, statusLabels, dDay, timingLabel, fitOrder, fitLabels, normalizeFit,
  autoItems, c7Actions, c7Checkable, isFirstChoice, suppEssayTip,
  type ApplicationRow, type CustomTask, type Round, type AppStatus,
} from './boardLogic'

interface BoardPageProps {
  userId: string
  profile: ProfileRow
}

// F4→F5 지원 학교(My Colleges) — 한 표로 지원 방식·상태 추적, 학교를 누르면 학교 맞춤 준비 + 내 원서 연동.
// 추천 없음: 사실 고지·규칙 검증·정리·추적까지만
export default function BoardPage({ userId, profile }: BoardPageProps) {
  const [schools, setSchools] = useState<School[] | null>(null)
  const [apps, setApps] = useState<ApplicationRow[]>([])
  const [tasks, setTasks] = useState<CustomTask[]>([])
  const [records, setRecords] = useState<AppRecords | null>(null)
  const [openId, setOpenId] = useState<number | null>(null) // 상세 열린 학교
  const [newTask, setNewTask] = useState('')
  const [prep, setPrep] = useState<PrepCtx | null>(null) // 학교별 준비물을 만드는 공식 자료
  const [feeOpen, setFeeOpen] = useState(false) // 표 아래 원서 총비용 계산기
  // 지원 표 ↔ 학교마다 다른 점: 위쪽 버튼으로 바로 전환 (주소에 ?view=policy가 있으면 처음부터 그 보기)
  const [view, setView] = useState<'board' | 'policy'>(() => (new URLSearchParams(window.location.search).get('view') === 'policy' ? 'policy' : 'board'))
  useEffect(() => { void loadPrepCtx().then(setPrep) }, [])
  const [taskBusy, setTaskBusy] = useState(false) // 커스텀 항목 추가 중복 방지 (Enter 연타·더블탭)

  const saveFailed = (message: string) =>
    alert(t(`저장에 실패했어요. 네트워크를 확인하고 다시 시도해 주세요.\n(${message})`, `Save failed. Check your connection and try again.\n(${message})`))

  const hasTarget =
    (profile.target_mode === 'schools' && profile.target_school_ids.length > 0) ||
    (profile.target_mode === 'tier' && profile.target_tier !== null)

  useEffect(() => {
    logEvent(userId, 'board_view')
  }, [userId])

  const demo = isDemoUser(userId)
  const db = demo ? null : supabase // 체험 모드: 쓰기는 화면 안에서만
  useEffect(() => {
    if (demo) {
      // 체험 모드: 목표 학교 + 예시 지원 현황
      Promise.all([loadSchools(), loadAppRecords(userId)]).then(([all, rec]) => {
        setSchools(all.filter((s) => profile.target_school_ids.includes(s.id)))
        setApps([...demoStore().applications])
        setTasks([])
        setRecords(rec)
      })
      return
    }
    if (!supabase || !hasTarget) {
      setSchools([])
      return
    }
    const schoolsQuery =
      profile.target_mode === 'schools'
        ? supabase.from('schools').select('*').in('id', profile.target_school_ids)
        : tierSchoolsQuery(profile.target_tier)
    Promise.all([
      schoolsQuery,
      supabase.from('applications').select('school_id, round, status, updated_at, student_deadline, fit').eq('user_id', userId),
      supabase.from('custom_tasks').select('id, school_id, title, done').eq('user_id', userId),
      loadAppRecords(userId),
    ]).then(([sc, ap, ct, rec]) => {
      // 지원 현황·할 일을 못 불러오면 빈 보드로 보여주지 않음 (재입력으로 인한 중복 방지)
      if (ap.error || ct.error) { window.dispatchEvent(new CustomEvent('app:load-error')); return }
      setSchools(localizeRows((sc.data ?? []) as School[]))
      setApps(((ap.data ?? []) as ApplicationRow[]).map((a) => ({ ...a, fit: normalizeFit(a.fit as string | null) })))
      setTasks((ct.data ?? []) as CustomTask[])
      setRecords(rec)
    }).catch(() => { /* 전역 안내 띠가 표시함 */ })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, profile.target_mode, profile.target_tier, profile.target_school_ids.join(',')])

  const appFor = (schoolId: number) => apps.find((a) => a.school_id === schoolId)
  const tasksFor = (schoolId: number) => tasks.filter((t) => t.school_id === schoolId)

  // 자동/체크 항목 완료 판정: custom_tasks에 같은 제목의 done 행이 있으면 완료
  const isItemDone = (schoolId: number, title: string) =>
    tasksFor(schoolId).some((t) => t.title === title && t.done)

  const upsertApp = async (schoolId: number, patch: Partial<ApplicationRow>) => {
    const prev = appFor(schoolId)
    const row: ApplicationRow = {
      school_id: schoolId,
      round: patch.round !== undefined ? patch.round : (prev?.round ?? null),
      status: patch.status ?? prev?.status ?? 'preparing',
      student_deadline: patch.student_deadline !== undefined ? patch.student_deadline : (prev?.student_deadline ?? null),
      fit: patch.fit !== undefined ? patch.fit : (prev?.fit ?? null),
      updated_at: new Date().toISOString(),
    }
    const before = apps
    setApps((list) => [...list.filter((a) => a.school_id !== schoolId), row])
    if (demo) { const list = demoStore().applications; const i = list.findIndex((a) => a.school_id === schoolId); if (i >= 0) list[i] = row; else list.push(row); return }
    if (supabase) {
      const { error } = await supabase.from('applications').upsert({ user_id: userId, ...row })
      if (error) {
        setApps(before) // 실패 시 되돌림
        saveFailed(error.message)
        return
      }
      if (patch.round) logEvent(userId, 'round_assigned')
    }
  }

  // 커스텀 항목 1건 토글 (id 기준 — 같은 제목이 여러 개여도 정확히 그 행만)
  const toggleTask = async (task: CustomTask) => {
    const done = !task.done
    setTasks((l) => l.map((t) => (t.id === task.id ? { ...t, done } : t)))
    if (!db) return
    const { error } = await db.from('custom_tasks').update({ done }).eq('id', task.id)
    if (error) {
      setTasks((l) => l.map((t) => (t.id === task.id ? { ...t, done: task.done } : t))) // 실패 시 되돌림
      saveFailed(error.message)
    }
  }

  // 자동/C7 항목 토글: custom_tasks에 같은 제목(한국어 원문 key) 행이 있으면 토글, 없으면 done=true로 생성
  const toggleDerivedItem = async (schoolId: number, title: string) => {
    const existing = tasksFor(schoolId).find((t) => t.title === title)
    if (existing) {
      await toggleTask(existing)
    } else {
      if (demo) { setTasks((l) => [...l, { id: demoId(), school_id: schoolId, title, done: true }]); return }
      if (!supabase || taskBusy) return
      setTaskBusy(true)
      const { data, error } = await supabase
        .from('custom_tasks')
        .insert({ user_id: userId, school_id: schoolId, title, done: true })
        .select('id, school_id, title, done')
        .single()
      setTaskBusy(false)
      if (error) { saveFailed(error.message); return }
      if (data) setTasks((l) => [...l, data as CustomTask])
    }
  }

  const addCustomTask = async (schoolId: number) => {
    const title = newTask.trim()
    if (!title || !supabase || taskBusy) return
    if (demo) { setTasks((l) => [...l, { id: demoId(), school_id: schoolId, title, done: false }]); setNewTask(''); return }
    setTaskBusy(true)
    const { data, error } = await supabase
      .from('custom_tasks')
      .insert({ user_id: userId, school_id: schoolId, title, done: false })
      .select('id, school_id, title, done')
      .single()
    setTaskBusy(false)
    if (error) { saveFailed(error.message); return } // 입력값 유지
    setNewTask('')
    if (data) setTasks((l) => [...l, data as CustomTask])
  }

  const deleteTask = async (id: number) => {
    const before = tasks
    setTasks((l) => l.filter((t) => t.id !== id))
    if (!db) return
    const { error } = await db.from('custom_tasks').delete().eq('id', id)
    if (error) {
      setTasks(before) // 실패 시 되돌림
      alert(t(`삭제에 실패했어요. 네트워크를 확인하고 다시 시도해 주세요.\n(${error.message})`, `Delete failed. Check your connection and try again.\n(${error.message})`))
    }
  }

  // 칸 안 정렬: 마감 시기순
  const byTiming = (list: School[]) =>
    [...list].sort(
      (a, b) =>
        timingSortKey(roundTiming(a, appFor(a.id)?.round ?? null) ?? a.rd_timing ?? null) -
        timingSortKey(roundTiming(b, appFor(b.id)?.round ?? null) ?? b.rd_timing ?? null),
    )

  // 11학년 여름 전: "미리 그려보는 단계" 안내
  const grade = profileGrade(profile)
  const isEarly = grade < 11 || (grade === 11 && currentSeason() !== 'summer')

  if (!hasTarget)
    return (
      <AppShell tab="colleges" title={t('지원 학교', 'My colleges')}>
        <div className="py-12 text-center">
          <Target size={40} strokeWidth={1.9} className="mx-auto block text-blue-600" />
          <p className="mt-3 text-sm text-gray-500">{t('목표 학교를 설정하면 지원 준비 표가 만들어져요.', 'Set your target schools to build your application table.')}</p>
          <button
            onClick={() => navigate('/schools')}
            className="mt-6 w-full rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white active:bg-blue-700"
          >
            {t('대학 둘러보기에서 목표 정하기', 'Pick targets in Browse colleges')}
          </button>
        </div>
      </AppShell>
    )

  if (schools === null)
    return <AppShell tab="colleges" title={t('지원 학교', 'My colleges')}><PageSkeleton compact /></AppShell>

  // 상단 요약: "ED 1 · EA 3 · RD 4 | 제출 2/8"
  const roundCounts = (['ed', 'ed2', 'ea', 'rea', 'rd'] as Round[])
    .map((r) => ({ r, n: apps.filter((a) => schools.some((s) => s.id === a.school_id) && a.round === r).length }))
    .filter((x) => x.n > 0)
  const submittedCount = apps.filter(
    (a) => schools.some((s) => s.id === a.school_id) && a.status !== 'preparing',
  ).length
  const warnings = boardWarnings(apps.filter((a) => schools.some((s) => s.id === a.school_id)), profile)

  // 학교별 체크 항목: 공식 자료로 만든 준비물(prep:키로 저장) + 전공 확정·재정지원 신청 결정
  const intl = profile.applicant_status !== 'domestic'
  const checkItems = (s: School): (PrepItem & { text: string })[] => [
    ...(prep ? prepItems(s, intl, prep.eng.get(s.id), prep.reqs.get(s.id), prep.css.get(s.id)).map((it) => ({ ...it, key: PREP_PREFIX + it.key, text: it.label })) : []),
    ...autoItems(s, profile).map((a) => ({ key: a.key, label: a.text, text: a.text })),
  ]
  const completion = (s: School) => {
    const app = appFor(s.id)
    const auto = checkItems(s)
    const c7 = c7Checkable(app) ? c7Actions(s) : []
    const customs = tasksFor(s.id).filter((t) => !t.title.startsWith('prep:') && !auto.some((a) => a.key === t.title) && !c7.some((c) => c.key === t.title))
    const total = auto.length + c7.length + customs.length
    const done =
      auto.filter((a) => isItemDone(s.id, a.key)).length +
      c7.filter((c) => isItemDone(s.id, c.key)).length +
      customs.filter((t) => t.done).length
    return { done, total }
  }

  const open = openId !== null ? schools.find((s) => s.id === openId) : null

  // ─── 카드 상세 ───
  if (open) {
    const app = appFor(open.id)
    const rounds = offeredRounds(open)
    const auto = checkItems(open)
    const c7 = c7Actions(open)
    const checkable = c7Checkable(app)
    const customs = tasksFor(open.id).filter((t) => !t.title.startsWith('prep:') && !auto.some((a) => a.key === t.title) && !c7.some((c) => c.key === t.title))
    const first = isFirstChoice(app)

    const fitBlock = (
      <div className={`rounded-xl border-2 px-4 py-4 ${first ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white'}`}>
        <p className="font-semibold text-gray-900">
          {t('이 학교에 맞춘 준비', 'Prep tailored to this school')} {first && <span className="ml-1 rounded-full bg-blue-600 px-2 py-0.5 text-xs text-white">{t('1지망 준비', 'First-choice prep')}</span>}
        </p>
        {open.what_they_value && open.what_they_value !== 'PLACEHOLDER' && (
          <div className="mt-2">
            <p className="text-sm leading-relaxed text-gray-600">{open.what_they_value}</p>
            {open.source_url && (
              <a href={open.source_url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline">
                {t('공식 출처 보기 ↗', 'View official source ↗')}
              </a>
            )}
          </div>
        )}
        {c7.length > 0 && (
          <div className="mt-3 flex flex-col gap-1.5">
            {c7.map(({ key, text }) => (
              <label key={key} className="flex items-start gap-2 text-sm text-gray-700">
                {checkable ? (
                  <input
                    type="checkbox"
                    checked={isItemDone(open.id, key)}
                    onChange={() => toggleDerivedItem(open.id, key)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"
                  />
                ) : (
                  <span className="mt-0.5 shrink-0 text-gray-300">•</span>
                )}
                <span>{text}</span>
              </label>
            ))}
            {open.c7_source_url && (
              <a href={open.c7_source_url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline">
                {t('CDS C7 공시 원문 ↗', 'CDS C7 source ↗')}
              </a>
            )}
          </div>
        )}
        <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-xs leading-relaxed text-gray-500">
          {suppEssayTip()}
        </p>
      </div>
    )

    // 내 원서 연동 블록 — 사실 배치만 (판단 문구 없음). 점수 자리 비교는 목표 학교 카드·학교 비교에서 봄
    const c7Slugs = open.c7_very_important ?? []
    const activityCount = records?.activities.length ?? 0
    const honorTop = records?.honors.reduce<string | null>((acc, h) => {
      const order = ['school', 'regional', 'national', 'international']
      return h.level && (!acc || order.indexOf(h.level) > order.indexOf(acc)) ? h.level : acc
    }, null)
    const dd = dDay(app?.student_deadline)

    const recordBlock = records && (
      <div className="mt-4 rounded-xl border-2 border-gray-200 bg-white px-4 py-4">
        <p className="font-semibold text-gray-900">{t('내 원서와 이 학교', 'My application vs. this school')}</p>
        <div className="mt-2 flex flex-col gap-2 text-sm text-gray-700">
          <div>
            <span className="text-gray-500">{t(`내 활동 ${activityCount}/10 · 수상 최고 범위 `, `My activities ${activityCount}/10 · highest honor level `)}</span>
            <span className="font-semibold">{honorTop ? { school: t('교내', 'School'), regional: t('지역·주', 'Regional / State'), national: t('전국', 'National'), international: t('국제', 'International') }[honorTop] : t('없음', 'None')}</span>
            {c7Slugs.length > 0 && (
              <p className="mt-1 text-xs text-gray-500">
                {t('이 학교 CDS Very Important: ', 'This school’s CDS Very Important: ')}{c7Slugs.map((s) => ({ rigor: t('교과난이도', 'Rigor'), class_rank: t('석차', 'Class rank'), gpa: 'GPA', standardized_tests: t('시험', 'Tests'), essay: t('에세이', 'Essay'), recommendations: t('추천서', 'Recommendations'), interview: t('인터뷰', 'Interview'), extracurricular: t('활동', 'Activities'), talent: t('재능', 'Talent'), character: t('인성', 'Character'), first_generation: t('1세대', 'First-gen'), alumni_relation: t('동문', 'Legacy'), geographical_residence: t('거주지', 'Geography'), state_residency: t('주 거주', 'State residency'), religious_affiliation: t('종교', 'Religion'), volunteer_work: t('봉사', 'Volunteering'), work_experience: t('직업경험', 'Work experience'), demonstrated_interest: t('관심 표현', 'Demonstrated interest') }[s] ?? s)).join(' · ')}
                {(c7Slugs.includes('extracurricular') || c7Slugs.includes('talent')) && activityCount === 0 && (
                  <> — <button onClick={() => navigate('/app/activities')} className="text-blue-600 underline">{t('활동 탭에서 기록', 'Record in the Activities tab')}</button></>
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    )

    return (
      <AppShell
        tab="colleges"
        title={open.name}
        onBack={() => setOpenId(null)}
        headerExtra={<SchoolLogo schoolId={open.id} name={open.name} size={36} />}
      >
        <div>
          {/* ED/ED2 배정 시 맞춤 준비 최상단 */}
          {first && <div className="mt-4">{fitBlock}</div>}

          <button onClick={() => navigate(`/schools/${slugify(open.name)}`)} className="mt-3 text-xs font-semibold text-blue-600 underline">{t('이 학교의 숫자·공식 자료 전체 보기 →', 'See all numbers and official sources for this school →')}</button>

          {/* 라운드 배정 */}
          <div className="mt-4 rounded-xl border-2 border-gray-200 bg-white px-4 py-4">
            <p className="font-semibold text-gray-900">{t('지원 라운드', 'Application round')}</p>
            <p className="mt-0.5 text-xs text-gray-400">{t('이 학교가 제공하는 라운드만 보여요. 선택은 언제든 바꿀 수 있어요.', 'Only rounds this school offers are shown. You can change your choice anytime.')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {rounds.map(({ round, timing }) => (
                <button
                  key={round}
                  onClick={() => upsertApp(open.id, { round: app?.round === round ? null : round })}
                  className={`rounded-full border-2 px-3 py-1.5 text-sm font-medium ${
                    app?.round === round
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-600'
                  }`}
                >
                  {roundLabels[round]}
                  {timing && <span className="ml-1 text-xs font-normal">{timingLabel(timing)}</span>}
                </button>
              ))}
            </div>
            {open.deadlines_source_url && (
              <a href={open.deadlines_source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-blue-600 underline">
                {t('공식 마감 페이지 확인 ↗', 'Check official deadline page ↗')}
              </a>
            )}
            {/* 학생 입력 마감일 — 툴은 날짜를 제공하지 않음 */}
            <div className="mt-3 border-t border-gray-100 pt-3">
              <label className="text-xs font-medium text-gray-500">{t('공식 페이지에서 확인한 마감일 (직접 입력) — 이틀 전 이메일 알림', 'Deadline confirmed on the official page (enter yourself) — email reminder 2 days before')}</label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="date"
                  value={app?.student_deadline ?? ''}
                  onChange={(e) => upsertApp(open.id, { student_deadline: e.target.value || null })}
                  className="flex-1 rounded-lg border-2 border-gray-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
                {dd !== null && (
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${dd < 0 ? 'bg-gray-100 text-gray-500' : dd <= 14 ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'}`}>
                    {dd < 0 ? `D+${-dd}` : dd === 0 ? 'D-Day' : `D-${dd}`}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 내 원서 연동 */}
          {recordBlock}

          {/* 이 학교만의 규칙 — GPA 보는 법·성적 내는 법·원서·추천서 */}
          <div className="mt-4"><PolicyBlock schoolId={open.id} courses={records?.courses ?? null} compact /></div>

          {/* 상태 */}
          <div className="mt-4 rounded-xl border-2 border-gray-200 bg-white px-4 py-4">
            <p className="font-semibold text-gray-900">{t('진행 상태', 'Status')}</p>
            <select
              value={app?.status ?? 'preparing'}
              onChange={(e) => upsertApp(open.id, { status: e.target.value as AppStatus })}
              className="mt-2 w-full rounded-xl border-2 border-gray-200 bg-white px-3 py-2.5 text-sm"
            >
              {(Object.keys(statusLabels) as AppStatus[]).map((st) => (
                <option key={st} value={st}>{statusLabels[st]}</option>
              ))}
            </select>
            {app && (
              <p className="mt-1.5 text-xs text-gray-400">
                {t('마지막 변경: ', 'Last updated: ')}{new Date(app.updated_at).toLocaleDateString(t('ko-KR', 'en-US'))}
              </p>
            )}
          </div>

          {/* 맞춤 준비 (ED/ED2 아니면 여기) */}
          {!first && <div className="mt-4">{fitBlock}</div>}

          {/* 체크리스트: 자동 + 커스텀 통합 */}
          <div className="mt-4 rounded-xl border-2 border-gray-200 bg-white px-4 py-4">
            <p className="font-semibold text-gray-900">{t('준비 체크리스트', 'Prep checklist')}</p>
            <p className="mt-0.5 text-xs text-gray-400">{t('이 학교가 요구하는 것을 공식 자료로 모았어요. 성적표·추천서 같은 공통 서류는 학교마다 내는 방식이 달라 넣지 않았어요. 요건은 바뀔 수 있으니 제출 전에 공식 페이지를 확인하세요.', 'What this school asks for, gathered from official sources. Shared documents like transcripts and recommendations are not listed because submission differs by school. Requirements change — confirm on the official page before submitting.')}</p>
            <div className="mt-3 flex flex-col gap-2">
              {auto.map(({ key, text: title, detail, link }) => (
                <div key={key} className="flex items-start gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    aria-label={title}
                    checked={isItemDone(open.id, key)}
                    onChange={() => toggleDerivedItem(open.id, key)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"
                  />
                  <div className="min-w-0 flex-1">
                    <p className={`break-words ${isItemDone(open.id, key) ? 'text-gray-400 line-through' : ''}`}>{title}</p>
                    {detail && <p className="mt-0.5 break-words text-[12.5px] leading-relaxed text-gray-500">{detail}</p>}
                    {link && (link.internal
                      ? <button onClick={() => navigate(link.href)} className="mt-0.5 text-[12px] font-semibold text-blue-600 underline">{link.label}</button>
                      : <a href={link.href} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-0.5 text-[12px] font-semibold text-blue-600 underline">{link.label}<ExternalLink size={11} /></a>)}
                  </div>
                </div>
              ))}
              {customs.map((task) => (
                <div key={task.id} className="flex items-start gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => toggleTask(task)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"
                  />
                  <span className="min-w-0 flex-1 break-words">{task.title}</span>
                  <button onClick={() => deleteTask(task.id)} aria-label={t('삭제', 'Delete')} className="text-gray-300 active:text-red-500"><X size={16} strokeWidth={2} /></button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) addCustomTask(open.id) }}
                placeholder={t('항목 추가 (예: 보충 에세이 1번 초안)', 'Add an item (e.g. Draft supplement #1)')}
                className="min-w-0 flex-1 rounded-xl border-2 border-gray-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <button
                onClick={() => addCustomTask(open.id)}
                disabled={taskBusy || !newTask.trim()}
                className="shrink-0 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white active:bg-blue-700 disabled:bg-gray-300"
              >
                {t('추가', 'Add')}
              </button>
            </div>
          </div>
        </div>
      </AppShell>
    )
  }

  // ─── 지원 학교 메인: 표 ───
  return (
    <AppShell tab="colleges" title={t('지원 학교', 'My colleges')} wide>
      <p className="mt-3 text-sm text-gray-600">
        {roundCounts.length > 0 ? roundCounts.map((x) => `${roundLabels[x.r]} ${x.n}`).join(' · ') : t('라운드 미배정', 'No rounds assigned')}
        {' | '}{t('제출', 'Submitted')} {submittedCount}/{schools.length}
      </p>
      {isEarly && (
        <p className="mt-2 rounded-xl bg-gray-100 px-3.5 py-2 text-xs text-gray-600">
          {t('지원 라운드·목표는 매년 바뀔 수 있어요 — 지금은 미리 그려보는 단계예요. 11학년 여름부터 본격 확정.', 'Rounds and targets can change every year — this is a sketching stage for now. Things firm up from the summer of 11th grade.')}
        </p>
      )}

      {/* 보기 전환: 스크롤하지 않고 '학교마다 다른 점'으로 바로 */}
      {schools.length > 0 && (
        <div data-board-view role="tablist" className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
          {([['board', t('지원 표', 'Application list')], ['policy', t('학교마다 다른 점', 'How schools differ')]] as const).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={view === k} data-board-view-tab={k} onClick={() => setView(k)}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[13px] font-semibold ${view === k ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}>
              {label}{k === 'policy' && <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10.5px] font-bold text-amber-900">{t('중요', 'Important')}</span>}
            </button>
          ))}
        </div>
      )}

      {view === 'policy' && schools.length > 0 ? (
        <PolicyTable schools={byTiming(schools)} courses={records?.courses ?? null} onOpen={setOpenId} />
      ) : (<>
      {/* 경고 3종 (표시, 차단 아님) */}
      {warnings.length > 0 && (
        <div className="mt-3 flex flex-col gap-2">
          {warnings.map((w) => (
            <p key={w.key} className="rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
              <AlertTriangle size={15} strokeWidth={2} className="mr-1.5 inline -mt-0.5" />{w.text}
            </p>
          ))}
        </div>
      )}

      {/* reach/match/safety 요약 — 학생 라벨 기준 */}
      {schools.length > 0 && (() => {
        const counts = fitOrder.map((f) => [f, schools.filter((s) => appFor(s.id)?.fit === f).length] as const)
        const labeled = counts.reduce((a, [, n]) => a + n, 0)
        const missing = fitOrder.filter((f) => counts.find(([k]) => k === f)![1] === 0)
        return (
          <div className="mt-4 rounded-xl bg-gray-100 px-4 py-3 text-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold text-gray-800">{t('내 리스트 균형', 'List balance')}</span>
              {counts.map(([f, n]) => <span key={f} className="text-gray-600">{fitLabels[f]} <strong>{n}</strong></span>)}
              <span className="text-xs text-gray-400">{t(`(${schools.length}개 중 ${labeled}개 분류)`, `(${labeled} of ${schools.length} labeled)`)}</span>
            </div>
            {labeled > 0 && missing.length > 0 && (
              <p className="mt-1 text-xs text-gray-500">{t(`아직 없는 그룹: ${missing.map((f) => fitLabels[f]).join(', ')} — 표의 “내 분류” 칸에서 정해 붙여보세요.`, `Not yet on your list: ${missing.map((f) => fitLabels[f]).join(', ')} — label them in the table’s “My label” column.`)}</p>
            )}
            {labeled === 0 && <p className="mt-1 text-xs text-gray-500">{t('표의 “내 분류” 칸에서 Reach/Target/Safety를 직접 정해보세요 — 툴은 판단하지 않고 내가 고른 분류만 저장해요.', 'Set Reach/Target/Safety yourself in the table’s “My label” column — the tool only stores your label.')}</p>}
          </div>
        )
      })()}

      <BoardTable userId={userId} demo={demo} profile={profile} schools={byTiming(schools)} essays={records?.essays ?? []} appFor={appFor} completion={completion}
          onPatch={(id, patch) => void upsertApp(id, patch)} onOpen={setOpenId} />

      <button data-board-plan-link onClick={() => navigate('/guide/apply?tab=rank')} className="mt-3 text-xs font-semibold text-blue-600 underline">{t('어느 학교를 ED·EA로 쓸지 고민되면 → 순위별 지원 계획에서 정하고 이 표에 옮기기', 'Not sure which school gets ED/EA? → Plan by priority, then copy it here')}</button>

      {profile.target_mode === 'schools' && schools.length > 0 && (
        <div data-board-fee className="mt-4">
          <button onClick={() => setFeeOpen(!feeOpen)} aria-expanded={feeOpen} className="flex w-full items-center gap-2 rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-left">
            <Receipt size={16} strokeWidth={2} className="shrink-0 text-gray-700" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-gray-900">{t('원서 총비용 계산기', 'Total application cost calculator')}</span>
              <span className="block text-xs text-gray-500">{t('원서비에 점수 보내는 비용·CSS Profile 비용까지 더해 봐요', 'Adds score-sending and CSS Profile fees to the application fees')}</span>
            </span>
            <ChevronDown size={16} className={`shrink-0 text-gray-400 transition-transform ${feeOpen ? 'rotate-180' : ''}`} />
          </button>
          {feeOpen && <div className="mt-2"><AppFeeCalculator profile={profile} schools={schools} /></div>}
        </div>
      )}
      </>)}

    </AppShell>
  )
}
