import { t } from '../i18n'
import type { ProfileRow } from '../lib/profile'
import { profileGrade } from '../lib/profile'
import type { AppRecords, EssayStatus } from './appData'
import { currentSeason } from '../lib/academics'

// 📋 원서 준비도 — 내 원서에 기록한 것만 세어서 "원서에 넣을 것이 얼마나 갖춰졌는지"를 %로 보여줌
// 규칙 기반(프로필·기록을 세기만 함). 합격 가능성과는 관계없음 — 화면에도 그렇게 적음.
// 항목·배점·기준은 편집 가이드(docs/readiness-review.md)

export type ReadyKey =
  | 'courses' | 'planCourses' | 'gpa' | 'activities' | 'actDetail' | 'honors'
  | 'sat' | 'english' | 'targets' | 'rounds' | 'essay' | 'supp' | 'recs'

export interface ReadyItem {
  key: ReadyKey
  label: string
  hint: string // 지금 하면 되는 일 한 줄
  path: string
  weight: number // 배점 (해당 없는 항목은 빠지고 나머지로 100% 환산)
  done: number // 0~1
}

export interface RecLike { status: 'planned' | 'asked' | 'agreed' | 'submitted' | 'declined' }
export interface ReadyInput {
  profile: ProfileRow
  rec: AppRecords
  recommenders: RecLike[]
  targetCount: number // 목표 학교 수 (학교를 직접 고른 경우)
  assigned: number // 지원 라운드를 정한 학교 수
  season?: 'fall' | 'spring' | 'summer' // 기본: 오늘 기준 시즌 (테스트용으로만 넘김)
}

export const READY_DONE_PCT = 90 // 이 이상이면 "준비 끝" 안내
const COURSES_PER_YEAR = 5 // 한 학년에 이만큼 적으면 그 학년은 채운 것으로 봄
const ACTIVITIES_FULL = 5
const HONORS_FULL = 3
const ESSAY: Record<EssayStatus, number> = { not_started: 0, brainstorm: 0.25, draft: 0.5, revising: 0.75, done: 1 }
const REC: Record<RecLike['status'], number> = { planned: 0.25, asked: 0.5, agreed: 0.75, submitted: 1, declined: 0 }

// 학년별 "먼저 할 일" 순서
const ORDER: Record<'early' | 'g11' | 'g12', ReadyKey[]> = {
  early: ['courses', 'activities', 'actDetail', 'planCourses', 'honors', 'gpa', 'targets', 'sat', 'english', 'essay', 'recs', 'rounds', 'supp'],
  g11: ['sat', 'courses', 'actDetail', 'activities', 'targets', 'english', 'honors', 'planCourses', 'essay', 'recs', 'gpa', 'rounds', 'supp'],
  g12: ['essay', 'rounds', 'supp', 'recs', 'sat', 'english', 'actDetail', 'activities', 'honors', 'courses', 'targets', 'gpa', 'planCourses'],
}

export function computeReadiness({ profile, rec, recommenders, targetCount, assigned, season = currentSeason() }: ReadyInput) {
  // 학년: 프로필에 졸업연도가 있으면 그걸로, 없으면(설문을 안 한 경우) 적어 둔 과목의 가장 높은 학년으로 짐작
  const gradeKnown = profile.grad_year != null
  const grade = gradeKnown ? Math.min(12, Math.max(9, profileGrade(profile))) : Math.min(12, Math.max(9, ...rec.courses.map((c) => Number(c.grade) || 9)))
  const intl = profile.applicant_status !== 'domestic'
  const items: ReadyItem[] = []
  const add = (key: ReadyKey, weight: number, done: number, label: string, hint: string, path: string) =>
    items.push({ key, weight, done: Math.max(0, Math.min(1, done)), label, hint, path })

  // 1) 과목·성적 — 9학년부터 지금 학년까지, 지난 학년은 성적까지
  const years: number[] = []
  for (let g = 9; g <= grade; g++) years.push(g)
  const yearScore = (g: number) => {
    const list = rec.courses.filter((c) => c.grade === g)
    if (list.length === 0) return 0
    const entered = Math.min(1, list.length / COURSES_PER_YEAR)
    if (g === grade) return entered // 이번 학년은 과목만 적어도 됨
    const graded = list.filter((c) => c.letter_grade !== null || c.percent !== null).length / list.length
    return entered * (0.5 + 0.5 * graded)
  }
  const missingYear = years.find((g) => yearScore(g) < 1)
  add('courses', 15, years.reduce((s, g) => s + yearScore(g), 0) / years.length,
    t('학년별 과목·성적', 'Courses & grades by year'),
    missingYear !== undefined
      ? t(`${missingYear}학년 과목${missingYear < grade ? '과 성적' : ''}을 적어 두기`, `Enter your grade ${missingYear} courses${missingYear < grade ? ' and grades' : ''}`)
      : '',
    '/app/education')

  // 2) 다음 학년에 들을 과목 (12학년은 해당 없음)
  if (grade < 12) {
    const next = rec.courses.filter((c) => c.grade === grade + 1).length
    add('planCourses', 5, next / COURSES_PER_YEAR, t('다음 학년에 들을 과목', 'Next year’s courses'),
      t(`${grade + 1}학년에 들을 과목을 미리 적어 두기`, `Plan your grade ${grade + 1} courses`), '/app/education')
  }

  // 3) GPA
  const gradedCount = rec.courses.filter((c) => c.letter_grade !== null || c.percent !== null).length
  add('gpa', 5, profile.gpa_band || gradedCount >= 3 ? 1 : gradedCount / 3, 'GPA', t('과목에 성적을 적어 GPA 계산하기', 'Enter course grades to calculate your GPA'), '/app/education')

  // 4) 활동 개수  5) 활동 설명·시간
  add('activities', 10, rec.activities.length / ACTIVITIES_FULL, t('활동 기록', 'Activities listed'),
    t(`활동을 ${ACTIVITIES_FULL}개까지 적어 두기 (지금 ${rec.activities.length}개)`, `List up to ${ACTIVITIES_FULL} activities (${rec.activities.length} now)`), '/app/activities')
  const filled = (a: AppRecords['activities'][number]) =>
    [a.position.trim() !== '', a.organization.trim() !== '', a.description.trim() !== '', a.grades.length > 0, a.hours_per_week !== null, a.weeks_per_year !== null].filter(Boolean).length / 6
  const thin = rec.activities.filter((a) => filled(a) < 1).length
  add('actDetail', 15, rec.activities.length > 0 ? rec.activities.reduce((s, a) => s + filled(a), 0) / rec.activities.length : 0,
    t('활동 설명·시간까지 채우기', 'Activity descriptions & hours'),
    rec.activities.length === 0
      ? t('활동을 적고 설명(150자)·시간을 채우기', 'Add an activity with its description (150 chars) and hours')
      : t(`설명이나 시간이 빈 활동 ${thin}개 채우기`, `Finish ${thin} activit${thin === 1 ? 'y' : 'ies'} missing a description or hours`),
    '/app/activities')

  // 6) 수상
  add('honors', 5, rec.honors.length / HONORS_FULL, t('수상 기록', 'Honors listed'),
    t(`수상·인정을 ${HONORS_FULL}개까지 적어 두기 (지금 ${rec.honors.length}개)`, `List up to ${HONORS_FULL} honors (${rec.honors.length} now)`), '/app/activities')

  // 7) SAT/ACT
  const hasSat = rec.tests.some((x) => (x.kind === 'sat' || x.kind === 'act') && x.total !== null) || profile.sat_status === 'taken'
  const satPlanned = rec.tests.some((x) => (x.kind === 'sat' || x.kind === 'act') && x.total === null && x.taken_on !== null)
  add('sat', 10, hasSat ? 1 : satPlanned ? 0.5 : profile.sat_status === 'studying' ? 0.3 : 0, t('SAT·ACT 점수', 'SAT / ACT score'),
    satPlanned ? t('SAT·ACT를 본 뒤 점수 기록하기', 'Record your SAT / ACT score after the test') : t('SAT·ACT 응시 예정일을 정해 적어 두기', 'Pick an SAT / ACT test date and add it'), '/app/testing')

  // 8) 영어 시험 — 국제학생만
  if (intl && !profile.school_in_us && profile.toefl_status !== 'exempt') {
    const hasEng = rec.tests.some((x) => (x.kind === 'toefl' || x.kind === 'ielts') && x.total !== null) || profile.toefl_status === 'scored'
    const engPlanned = rec.tests.some((x) => (x.kind === 'toefl' || x.kind === 'ielts') && x.total === null && x.taken_on !== null)
    add('english', 5, hasEng ? 1 : engPlanned ? 0.5 : profile.toefl_status === 'studying' ? 0.3 : 0, t('영어 시험 점수', 'English test score'),
      engPlanned ? t('영어 시험을 본 뒤 점수 기록하기', 'Record your English test score after the test') : t('TOEFL·IELTS 응시 예정일을 정해 적어 두기', 'Pick a TOEFL / IELTS test date and add it'), '/app/testing')
  }

  // 9) 목표 학교  10) 지원 라운드
  const tier = profile.target_mode === 'tier' && profile.target_tier !== null
  add('targets', 5, targetCount > 0 ? 1 : tier ? 0.5 : 0, t('목표 학교 정하기', 'Target schools chosen'),
    t('지원할 학교를 목표 목록에 담기', 'Add the schools you plan to apply to'), '/schools')
  if (targetCount > 0) {
    add('rounds', 5, assigned / targetCount, t('학교별 지원 방식 정하기', 'Application round per school'),
      t(`지원 방식(ED·EA·RD)을 안 정한 학교 ${Math.max(0, targetCount - assigned)}곳 정하기`, `Pick a round (ED / EA / RD) for ${Math.max(0, targetCount - assigned)} school(s)`), '/app/colleges')
  }

  // 11) 개인 에세이  12) 학교별 에세이
  const personal = rec.essays.filter((e) => e.school_id === null)
  add('essay', 10, personal.length > 0 ? Math.max(...personal.map((e) => ESSAY[e.status])) : 0, t('개인 에세이', 'Personal essay'),
    t('Common App 개인 에세이를 한 단계 더 진행하기', 'Move your Common App personal essay one step forward'), '/app/writing')
  if (targetCount > 0) {
    const supp = rec.essays.filter((e) => e.school_id !== null)
    add('supp', 5, supp.length > 0 ? supp.reduce((s, e) => s + ESSAY[e.status], 0) / supp.length : 0, t('학교별 에세이', 'School-specific essays'),
      supp.length === 0 ? t('목표 학교의 보충 에세이를 목록에 추가하기', 'Add your target schools’ supplemental essays') : t('학교별 에세이를 한 단계 더 진행하기', 'Move a supplemental essay one step forward'),
      '/app/writing')
  }

  // 13) 추천서 — 가장 많이 진행된 두 분 기준
  const best = recommenders.map((r) => REC[r.status]).sort((a, b) => b - a).slice(0, 2)
  add('recs', 5, best.reduce((s, v) => s + v, 0) / 2, t('추천서', 'Recommendations'),
    recommenders.filter((r) => r.status !== 'declined').length < 2 ? t('추천서를 부탁할 선생님 두 분 정해서 적기', 'Decide on two teachers to ask and add them') : t('추천서 진행 상태를 한 단계 더 진행하기', 'Move your recommendations one step forward'),
    '/app/recommenders')

  const total = items.reduce((s, i) => s + i.weight, 0)
  const pct = Math.round((items.reduce((s, i) => s + i.weight * i.done, 0) / total) * 100)
  // 11학년 여름방학(6~7월)부터는 지원할 학교가 정해져 있어야 함 — 아직 안 골랐으면 그걸 맨 먼저 권함
  const pickSchools: 'summer11' | 'g12' | null = targetCount > 0 ? null : grade === 11 && season === 'summer' ? 'summer11' : grade >= 12 ? 'g12' : null
  const base = ORDER[grade >= 12 ? 'g12' : grade === 11 ? 'g11' : 'early']
  const order: ReadyKey[] = pickSchools ? ['targets', ...base.filter((k) => k !== 'targets')] : base
  const next = items
    .filter((i) => i.done < 1)
    .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
    .slice(0, 3)
    .map((i) => ({ ...i, gain: Math.max(1, Math.round(((i.weight * (1 - i.done)) / total) * 100)) }))
  return { pct, items, next, grade, gradeKnown, ready: pct >= READY_DONE_PCT, pickSchools }
}

export type ReadyResult = ReturnType<typeof computeReadiness>
