import { useEffect, useRef, useState } from 'react'
import type { ChecklistItem, School } from '../lib/types'
import { supabase } from '../lib/supabase'
import { tierSchoolsQuery } from '../lib/tierSchools'
import { countStoryExposure, filterChecklist, profileGrade, type ProfileRow } from '../lib/profile'
import { currentSeasonLabel } from '../lib/academics'
import { computeScores, weakestAxis, strongestAxis, scoreLevel, gradeBandMatches, axisDiagnosis, type AxisScores, type CourseLike } from '../lib/score'
import { logEvent } from '../lib/analytics'
import { t, localizeRows } from '../i18n'
import { entriesForSchool, sortEntries } from '../deadlines/DeadlinesPage'
import { recordOverrides, type RecordOverrides } from '../lib/recordScore'
import type { Activity, Honor } from '../app/appData'
import { tierLabels } from '../onboarding/labels'
import { loadPlans, plannedScores, type Plan } from '../app/plans'
import type { SeasonPoint } from './GrowthChart'

interface PrevReport {
  season_label: string
  snapshot: { done: number; total: number }
}

interface Prescription {
  axis: string
  level: string
  grade_band: string
  text_ko: string
}

interface Appeal {
  axis: string
  text_ko: string
}

// 시즌 리포트의 데이터 — 대시보드(/)·시즌 리포트(/reports/current)·리포트 목록(/reports)이 함께 씀.
// 체크리스트·목표 학교·6축 점수를 불러오고, 이번 시즌 스냅샷(reports)을 저장함(시즌 체크인 판단과 지난 시즌 비교의 근거)
export function useSeasonReport(userId: string, profile: ProfileRow, demo = false) {
  const [items, setItems] = useState<ChecklistItem[]>([])
  const [allItems, setAllItems] = useState<ChecklistItem[]>([])
  const [schools, setSchools] = useState<School[]>([])
  const [checkedIds, setCheckedIds] = useState<Set<number>>(new Set())
  const [carriedIds, setCarriedIds] = useState<Set<number>>(new Set())
  const [allDoneIds, setAllDoneIds] = useState<Set<number>>(new Set()) // 전 시즌 누적 완료 (스토리 준비 분자)
  const [prevReport, setPrevReport] = useState<PrevReport | null>(null)
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([])
  const [appeals, setAppeals] = useState<Appeal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // F4 연동: 보드 라운드 배정 → 다가오는 마감을 배정 라운드 기준으로
  const [assignedRounds, setAssignedRounds] = useState<{ school_id: number; round: string | null; student_deadline?: string | null }[]>([])
  // F5 연동: 내 원서 활동·수상 기록 → spike/leadership/validation 기록 기반 점수
  const [overrides, setOverrides] = useState<RecordOverrides>({ spike: null, leadership: null, validation: null })
  const [courseRecords, setCourseRecords] = useState<CourseLike[]>([]) // rigor 축 실기록 계산용 (학업 탭 과목·성적)
  const [plans, setPlans] = useState<Plan[]>([]) // F6 내 계획 → 6축 점선
  const [seasons, setSeasons] = useState<SeasonPoint[]>([]) // 시즌별 스냅샷 전체 (리포트 목록·성장 그래프)

  useEffect(() => {
    if (!supabase || demo) return
    supabase
      .from('applications')
      .select('school_id, round, student_deadline')
      .eq('user_id', userId)
      .then(({ data }) => setAssignedRounds(data ?? []))
    Promise.all([
      supabase.from('activities').select('*').eq('user_id', userId),
      supabase.from('honors').select('*').eq('user_id', userId),
      supabase.from('courses').select('*').eq('user_id', userId),
    ]).then(([a, h, c]) => {
      setOverrides(recordOverrides((a.data ?? []) as Activity[], (h.data ?? []) as Honor[]))
      setCourseRecords((c.data ?? []) as CourseLike[])
    })
    loadPlans(userId).then(setPlans)
  }, [userId])
  const seasonLabel = currentSeasonLabel()
  const grade = profileGrade(profile)
  const graduated = !!profile.graduated
  const isIntl = profile.applicant_status !== 'domestic'

  useEffect(() => {
    if (!supabase) return
    const schoolsQuery =
      profile.target_mode === 'schools'
        ? supabase.from('schools').select('*').in('id', profile.target_school_ids)
        : profile.target_mode === 'tier' && profile.target_tier
          ? tierSchoolsQuery(profile.target_tier)
          : null

    Promise.all([
      supabase.from('checklist_items').select('*'),
      demo ? Promise.resolve({ data: [] as { item_id: number; status: string }[], error: null }) : supabase
        .from('user_checks')
        .select('item_id,status')
        .eq('user_id', userId)
        .eq('season_label', seasonLabel),
      schoolsQuery ?? Promise.resolve({ data: [], error: null }),
      demo ? Promise.resolve({ data: [] as unknown[], error: null }) : supabase
        .from('reports')
        .select('season_label,snapshot,created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
      supabase.from('prescriptions').select('*'),
      supabase.from('appeal_strategies').select('*'),
      demo ? Promise.resolve({ data: [] as { item_id: number }[], error: null }) : supabase.from('user_checks').select('item_id').eq('user_id', userId).eq('status', 'done'),
    ]).then(([itemsRes, checksRes, schoolsRes, prevRes, presRes, appealRes, allDoneRes]) => {
      // 체크·지난 리포트 중 하나라도 못 불러오면 오류 화면 — 빈 체크 상태로 이번 시즌 스냅샷을 덮어쓰지 않도록
      const failed = itemsRes.error ?? checksRes.error ?? prevRes.error ?? allDoneRes.error
      if (failed) setError(failed.message)
      else {
        const all = localizeRows(itemsRes.data as ChecklistItem[])
        const filtered = filterChecklist(all, profile)
        setAllItems(all)
        setItems(filtered)
        // 체험 모드: 이번 시즌 항목 약 1/3을 완료한 상태로 시작 (진행률·레이더가 비어 보이지 않게)
        if (demo) {
          const done = filtered.slice(0, Math.ceil(filtered.length / 3)).map((i) => i.id)
          setCheckedIds(new Set(done))
          setAllDoneIds(new Set(done))
        }
      }
      if (checksRes.data && !demo) {
        setCheckedIds(new Set(checksRes.data.filter((c) => c.status === 'done').map((c) => c.item_id)))
        setCarriedIds(new Set(checksRes.data.filter((c) => c.status === 'carried').map((c) => c.item_id)))
      }
      if (schoolsRes.data) {
        setSchools(localizeRows(schoolsRes.data as School[]).sort((a, b) => (a.usnews_rank ?? 9999) - (b.usnews_rank ?? 9999)))
      }
      if (prevRes.data) {
        // 같은 시즌 행이 중복 저장된 경우(과거 경쟁 조건) 시즌당 1개(가장 최근)만 사용
        const bySeason = new Map<string, PrevReport & { snapshot: { scores?: Partial<AxisScores> } }>()
        for (const r of prevRes.data as (PrevReport & { snapshot: { scores?: Partial<AxisScores> } })[]) bySeason.set(r.season_label, r)
        const all = [...bySeason.values()]
        setSeasons(all.map((r) => { const snap = r.snapshot as SeasonPoint & { scores?: Partial<AxisScores> }; return { season_label: r.season_label, scores: snap.scores ?? {}, done: snap.done ?? 0, total: snap.total ?? 0, plans: snap.plans } }))
        const past = all.filter((r) => r.season_label !== seasonLabel)
        if (past.length > 0) setPrevReport(past[past.length - 1])
      }
      if (presRes.data) setPrescriptions(localizeRows(presRes.data as Prescription[]))
      if (appealRes.data) setAppeals(localizeRows(appealRes.data as Appeal[]))
      if (allDoneRes.data && !demo) setAllDoneIds(new Set(allDoneRes.data.map((c) => c.item_id)))
      setLoading(false)
    })
  }, [userId, seasonLabel]) // eslint-disable-line react-hooks/exhaustive-deps

  // 이월 항목: 이번 시즌 필터에 없는 체크 기록 (지난 시즌에서 가져온 것)
  const itemIds = new Set(items.map((i) => i.id))
  const carriedItems = allItems.filter(
    (i) => !itemIds.has(i.id) && (carriedIds.has(i.id) || checkedIds.has(i.id)),
  )
  const trackedItems = [...items, ...carriedItems]
  const checkedItems = trackedItems.filter((i) => checkedIds.has(i.id))
  // 스토리 준비: 분자 = 전 시즌 누적 완료된 story 항목, 분모 = 현재 학년까지 노출된 story 항목 (§0-2)
  const storyItemIds = new Set(allItems.filter((i) => i.axis === 'story').map((i) => i.id))
  const storyDone = [...allDoneIds].filter((id) => storyItemIds.has(id)).length
  const storyStats = { done: storyDone, exposed: countStoryExposure(allItems, profile) }
  // 아직 안 들은(다음 학년 이후로 적어 둔) 과목은 지금 점수에 넣지 않음
  const takenCourses = profile.grad_year == null ? courseRecords : courseRecords.filter((c) => c.grade == null || c.grade <= grade)
  const scores = computeScores(profile, checkedItems, storyStats, overrides, takenCourses)
  const recordBased = overrides.spike !== null || overrides.leadership !== null || overrides.validation !== null
  // F6: 계획 반영 시 점수(점선) + 숫자 진단 한 줄
  const activePlans = plans.filter((p) => p.status !== 'done')
  const planned = activePlans.length > 0 ? plannedScores(scores, activePlans) : null
  const weakest = weakestAxis(scores)
  // 약한 축 처방(§4 prescriptions): 축+등급+학년대 매칭, 없으면 기본 문구
  const weakLevel = scoreLevel(scores[weakest])
  const prescription =
    prescriptions.find(
      (p) => p.axis === weakest && p.level === weakLevel && gradeBandMatches(p.grade_band, grade),
    )?.text_ko ?? axisDiagnosis[weakest]
  // 어필 전략: 가장 강한 축이 원서의 중심축 (모든 축이 약하면 'none' 문구)
  const strongest = strongestAxis(scores)
  const appealAxis = scores[strongest] >= 40 ? strongest : 'none'
  const appealText = appeals.find((a) => a.axis === appealAxis)?.text_ko ?? null
  const doneCount = checkedItems.length
  const totalCount = trackedItems.length

  // 시즌 스냅샷 저장 (reports) — 리포트를 볼 때마다 최신으로 갱신
  // 저장은 직렬화(chain)해서 순서 보장
  const snapshotChain = useRef<Promise<void>>(Promise.resolve())
  useEffect(() => {
    if (!supabase || loading || error || demo) return
    const seasonPlans = plans.filter((p) => p.season_label === seasonLabel)
    const snapshot = {
      done: doneCount, total: totalCount, scores,
      plans: { done: seasonPlans.filter((p) => p.status === 'done').length, total: seasonPlans.length },
    }
    snapshotChain.current = snapshotChain.current
      .then(async () => {
        // (user_id, season_label) 유니크 인덱스 기준 upsert — 두 탭이 동시에 저장해도 중복 행 없음
        await supabase!.from('reports').upsert({ user_id: userId, season_label: seasonLabel, snapshot }, { onConflict: 'user_id,season_label' })
      })
      .catch(() => {})
  }, [loading, doneCount, totalCount, plans, overrides]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = async (itemId: number) => {
    if (!supabase) return
    const wasChecked = checkedIds.has(itemId)
    if (demo) {
      // 체험 모드: 화면에서만 토글 (저장 안 함)
      const flip = (prev: Set<number>) => { const n = new Set(prev); if (wasChecked) n.delete(itemId); else n.add(itemId); return n }
      setCheckedIds(flip)
      setAllDoneIds(flip)
      return
    }
    if (!wasChecked) logEvent(userId, 'check')
    // 누적 완료 집합도 동기화 (스토리 준비 점수 즉시 반영)
    setAllDoneIds((prev) => {
      const next = new Set(prev)
      if (wasChecked) next.delete(itemId)
      else next.add(itemId)
      return next
    })
    const isCarried = carriedIds.has(itemId) || (!itemIds.has(itemId) && wasChecked)
    setCheckedIds((prev) => {
      const next = new Set(prev)
      if (wasChecked) next.delete(itemId)
      else next.add(itemId)
      return next
    })
    if (isCarried) {
      // 이월 항목은 행을 지우지 않고 carried ↔ done으로 상태만 전환
      setCarriedIds((prev) => {
        const next = new Set(prev)
        if (wasChecked) next.add(itemId)
        else next.delete(itemId)
        return next
      })
      const r = await supabase.from('user_checks').upsert({
        user_id: userId,
        item_id: itemId,
        season_label: seasonLabel,
        status: wasChecked ? 'carried' : 'done',
      })
      if (r.error) {
        // 저장 실패 → 화면도 원래대로 (체크·이월·누적 완료)
        const undo = (prev: Set<number>, add: boolean) => { const n = new Set(prev); if (add) n.add(itemId); else n.delete(itemId); return n }
        setCheckedIds((prev) => undo(prev, wasChecked))
        setAllDoneIds((prev) => undo(prev, wasChecked))
        setCarriedIds((prev) => undo(prev, !wasChecked))
        alert(t('저장에 실패했어요. 네트워크를 확인하고 다시 시도해 주세요.', 'Save failed. Check your connection and try again.'))
      }
      return
    }
    const result = wasChecked
      ? await supabase
          .from('user_checks')
          .delete()
          .eq('user_id', userId)
          .eq('item_id', itemId)
          .eq('season_label', seasonLabel)
      : await supabase
          .from('user_checks')
          .upsert({ user_id: userId, item_id: itemId, season_label: seasonLabel, status: 'done' })
    if (result.error) {
      alert(t('저장에 실패했어요. 네트워크를 확인하고 다시 시도해 주세요.', 'Save failed. Check your connection and try again.'))
      setAllDoneIds((prev) => {
        const next = new Set(prev)
        if (wasChecked) next.add(itemId)
        else next.delete(itemId)
        return next
      })
      setCheckedIds((prev) => {
        const next = new Set(prev)
        if (wasChecked) next.add(itemId)
        else next.delete(itemId)
        return next
      })
    }
  }

  const commonItems = items.filter((i) => !i.intl_only)
  const intlItems = items.filter((i) => i.intl_only)

  const targetText =
    profile.target_mode === 'schools'
      ? schools.map((s) => s.name).join(' · ')
      : profile.target_mode === 'tier' && profile.target_tier
        ? tierLabels[profile.target_tier]
        : t('목표 미정', 'No target yet')

  const prevPct =
    prevReport && prevReport.snapshot.total > 0
      ? Math.round((prevReport.snapshot.done / prevReport.snapshot.total) * 100)
      : null
  const nowPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0

  // F3: 12학년 Fall — 다가오는 마감 3줄 (가을 조기지원 우선, 이어서 겨울). 보드 배정 라운드가 있으면 그 기준
  const roundToPlan: Record<string, string> = { ed: 'ED', ed2: 'ED II', ea: 'EA', rea: 'REA', rd: 'RD' }
  const allDeadlines = schools.flatMap(entriesForSchool).filter((e) => {
    const app = assignedRounds.find((r) => r.school_id === e.school.id)
    if (!app?.round) return true
    return e.plan === roundToPlan[app.round]
  })
  const upcomingDeadlines = [
    ...sortEntries(allDeadlines.filter((e) => e.plan === 'ED' || e.plan === 'EA' || e.plan === 'REA')),
    ...sortEntries(allDeadlines.filter((e) => e.plan === 'ED II' || e.plan === 'RD')),
  ].slice(0, 3)

  return {
    loading, error, seasonLabel, grade, graduated, isIntl,
    items, schools, checkedIds, carriedItems, trackedItems, commonItems, intlItems, toggle,
    scores, planned, activePlans, weakest, prescription, appealText, recordBased,
    doneCount, totalCount, prevPct, nowPct, targetText,
    assignedRounds, roundToPlan, upcomingDeadlines, seasons,
  }
}

export type SeasonReport = ReturnType<typeof useSeasonReport>
