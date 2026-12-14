import { profileGrade, type ProfileRow } from '../lib/profile'
import type { Course, TestScore } from './appData'

// 학업 탭에 적은 AP 과목 중 시험 기록(점수·응시 예정)이 아직 없는 과목 — 시험 탭·대시보드에서 "점수만 넣으면 되게" 보여줌
const key = (s: string) => s.toLowerCase().replace(/^\s*ap\s+/, '').replace(/[^a-z0-9가-힣]/g, '')

// 지금 학년: 프로필에 졸업연도가 있으면 그걸로, 없으면 적어 둔 과목의 가장 높은 학년
export function currentGrade(profile: ProfileRow, courses: Course[]): number {
  if (profile.grad_year != null) return profileGrade(profile)
  return Math.min(12, Math.max(9, ...courses.map((c) => Number(c.grade) || 9)))
}

// 과목 이름과 시험 과목 이름이 조금 달라도 같은 것으로 봄 (예: "AP World History" ↔ "World History: Modern")
const matches = (k: string, have: Set<string>) => have.has(k) || [...have].some((h) => (k.length >= 5 && h.includes(k)) || (h.length >= 5 && k.includes(h)))

export interface PendingAp { name: string; grade: number; current: boolean }

export function pendingApCourses(courses: Course[], tests: TestScore[], grade: number): PendingAp[] {
  // 시험 줄(점수·응시 예정·독학으로 따로 추가한 것)이 이미 있는 과목은 뺌
  const have = new Set(tests.filter((x) => x.kind === 'ap' && x.subject).map((x) => key(x.subject!)))
  const seen = new Set<string>()
  return courses
    .filter((c) => c.level === 'ap' && c.grade <= grade && c.name.trim() !== '')
    .sort((a, b) => b.grade - a.grade || a.name.localeCompare(b.name))
    .filter((c) => { const k = key(c.name); if (!k || matches(k, have) || seen.has(k)) return false; seen.add(k); return true })
    .map((c) => ({ name: c.name.trim(), grade: c.grade, current: c.grade === grade }))
}
