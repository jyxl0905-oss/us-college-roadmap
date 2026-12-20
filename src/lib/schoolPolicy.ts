import { t } from '../i18n'
import { subjectOf } from './courseRecs'
import { courseLetter, LETTER_POINTS } from '../app/gpa'
import type { Course } from '../app/appData'

// 학교마다 다른 규칙 — GPA를 다시 계산하는지, 성적을 어떻게 내는지, 어떤 원서를 쓰는지, 추천서를 몇 장 받는지.
// 전부 각 대학(또는 대학 시스템) 공식 페이지에 적힌 것만. 적혀 있지 않으면 null(= "공식 안내 없음")로 둠.
export interface GpaRule {
  recalculates: 'yes' | 'no' | 'context' | 'not_stated' // context = "고등학교 상황 안에서 본다"고만 밝힘(계산법 없음)
  years: '9-11' | '10-11' | '9-12' | null
  courses: 'core' | 'all' | 'a-g' | null
  weighting: 'unweighted' | 'weighted' | 'both' | null
  plus_minus: 'counted' | 'ignored' | null
  // 숫자로 분명히 공개된 학교만: Honors·AP/IB 가산점과 상한(학기 수). 없으면 "내 GPA 다시 계산"을 하지 않음
  calc: { honors: number; ap: number; cap_semesters: number | null; cap_g10_semesters: number | null; min_letter: string | null } | null
  short_ko?: string; short_en?: string // 칩에 쓸 한 줄을 직접 정한 경우 (다시 계산 여부와 상관없는 공식 설명)
  // 학교가 같은 계산 방식으로 발표한 합격자 GPA 범위(가운데 50%). 지금은 UC 9곳 — UC 공식 합격자 자료가 '10–11학년 A-G 과목, 우등 과목 8개까지'로 계산한다고 밝힘
  admit_range?: { low: number; high: number; term_ko: string; term_en: string; source_url: string }
  summary_ko: string | null; summary_en: string | null
  source_url: string | null
}
export interface GradesRule { method: 'transcript' | 'self_report' | 'either' | 'both' | null; system: string | null; summary_ko: string | null; summary_en: string | null; source_url: string | null }
export type Platform = 'common_app' | 'coalition' | 'own' | 'uc' | 'csu' | 'applytexas' | 'questbridge'
export interface RecsRule {
  counselor: 'required' | 'optional' | 'not_accepted' | null
  teacher_required: number | null
  extra_allowed: number | null
  short_ko?: string; short_en?: string // 칩에 쓸 한 줄을 직접 정한 경우
  any_required?: number | null // 선생님·카운슬러 누구든 합쳐서 이만큼 (예: USC는 둘 중 한 명에게 1장)
  rule_ko: string | null; rule_en: string | null
  source_url: string | null
}
export interface SchoolPolicy {
  id: number
  gpa: GpaRule | null
  grades: GradesRule | null
  platforms: { list: Platform[]; source_url: string | null } | null
  recs: RecsRule | null
  other: { summary_ko: string | null; summary_en: string | null; source_url: string | null } | null
}
export interface UcItem { topic_ko: string; topic_en: string; ca_ko: string; ca_en: string; uc_ko: string; uc_en: string; source_url: string } // ca = Common App 학교의 보통 경우(비교용, 비어 있으면 표시 안 함)
interface PolicyFile { verified_at: string; schools: SchoolPolicy[]; uc_guide: UcItem[]; csu_guide: UcItem[] }

let cache: Promise<PolicyFile> | null = null
const loadFile = () => (cache ??= import('../data/schoolPolicy.json').then((m) => m.default as unknown as PolicyFile))
export const loadSchoolPolicy = (): Promise<Map<number, SchoolPolicy>> => loadFile().then((f) => new Map(f.schools.map((s) => [s.id, s])))
export const loadUcGuide = (): Promise<{ uc: UcItem[]; csu: UcItem[]; verified_at: string }> => loadFile().then((f) => ({ uc: f.uc_guide, csu: f.csu_guide, verified_at: f.verified_at }))

export const PLATFORM_LABEL: Record<Platform, [string, string]> = {
  common_app: ['Common App', 'Common App'],
  coalition: ['Coalition (Scoir)', 'Coalition (Scoir)'],
  own: ['학교 자체 원서', 'Own application'],
  uc: ['UC 원서', 'UC Application'],
  csu: ['Cal State Apply', 'Cal State Apply'],
  applytexas: ['ApplyTexas', 'ApplyTexas'],
  questbridge: ['QuestBridge', 'QuestBridge'],
}
export const platformText = (p: SchoolPolicy['platforms']) => (p?.list.length ? p.list.filter((x) => x !== 'questbridge').map((x) => t(...PLATFORM_LABEL[x])).join(' · ') : null)
// Common App을 쓰지 않는 학교 (따로 원서를 써야 함)
export const needsOtherApp = (p: SchoolPolicy | undefined) => !!p?.platforms?.list.length && !p.platforms.list.includes('common_app')

// "GPA를 어떻게 보나" 한 줄 (표·칩용)
export function gpaShort(g: GpaRule | null | undefined): { label: string; tone: 'yes' | 'no' | 'none' } {
  if (!g || g.recalculates === 'not_stated') return { label: t('공식 안내 없음', 'Not stated'), tone: 'none' }
  if (g.short_ko) return { label: t(g.short_ko, g.short_en ?? g.short_ko), tone: 'no' }
  if (g.recalculates === 'no') return { label: t('다시 계산 안 함', 'Not recalculated'), tone: 'no' }
  if (g.recalculates === 'context') return { label: t('고등학교 상황에 맞춰 봄', 'Read in school context'), tone: 'no' }
  const parts = [
    g.years ? t(`${g.years}학년`, `Grades ${g.years}`) : null,
    g.courses === 'core' ? t('주요 과목만', 'core courses') : g.courses === 'a-g' ? t('A-G 과목만', 'A-G courses') : null,
    g.weighting === 'unweighted' ? t('가중치 없이', 'unweighted') : g.weighting === 'weighted' ? t('AP·IB 등 가산', 'bonus for AP/IB') : g.weighting === 'both' ? t('가중·비가중 둘 다', 'weighted & unweighted') : null,
    g.plus_minus === 'ignored' ? t('+/− 구분 없음', 'no plus/minus') : null,
  ].filter(Boolean)
  return { label: parts.length ? `${t('다시 계산', 'Recalculated')} · ${parts.join(' · ')}` : t('다시 계산', 'Recalculated'), tone: 'yes' }
}

export function recsShort(r: RecsRule | null | undefined): string | null {
  if (!r) return null
  if (r.counselor === 'not_accepted' && r.teacher_required === 0) return t('추천서 안 받음', 'No letters')
  if (r.short_ko) return t(r.short_ko, r.short_en ?? r.short_ko)
  if (r.any_required) return t(`선생님 또는 카운슬러 ${r.any_required}장`, `${r.any_required} from a teacher or counselor`)
  const parts = [
    r.teacher_required != null ? (r.teacher_required === 0 ? t('선생님 필수 없음', 'no teacher letter required') : t(`선생님 ${r.teacher_required}장`, `${r.teacher_required} teacher`)) : null,
    r.counselor === 'required' ? t('카운슬러 1장', 'counselor') : r.counselor === 'optional' ? t('카운슬러 선택', 'counselor optional') : null,
    r.extra_allowed ? t(`추가 ${r.extra_allowed}장까지`, `up to ${r.extra_allowed} extra`) : null,
  ].filter(Boolean)
  return parts.length ? parts.join(' + ') : null
}

export function gradesShort(g: GradesRule | null | undefined): string | null {
  if (!g?.method) return null
  const sys = g.system ? ` (${g.system === 'UC application' ? t('UC 원서', 'UC application') : g.system})` : ''
  return g.method === 'both' ? t(`직접 입력 + 성적표 둘 다${sys}`, `Self-report + transcript${sys}`) : g.method === 'self_report' ? t(`내가 직접 입력${sys}`, `Self-reported${sys}`) : g.method === 'either' ? t(`직접 입력 또는 성적표${sys}`, `Self-report or transcript${sys}`) : t('학교가 성적표 발송', 'School sends transcript')
}

// 이 학교 방식으로 내 GPA를 다시 계산 (참고치) — 규칙이 숫자로 분명히 공개된 학교만.
// 주요 과목 = 영어·수학·과학·사회·외국어로 분류되는 과목. A-G는 과목명만으로 승인 여부를 알 수 없어, 비학업 과목만 빼고 어림함.
export interface PolicyGpa { unweighted: number; weighted: number | null; counted: number; skipped: number }
const NON_ACADEMIC = /\b(p\.?e\.?|physical education|health|advisory|study hall|homeroom|teacher aide|office aide)\b|체육|보건|자습|창체|동아리/i
const PLAIN: Record<string, number> = { A: 4, B: 3, C: 2, D: 1, F: 0 }
export function policyGpa(courses: Course[], g: GpaRule | null | undefined): PolicyGpa | null {
  // 방법을 하나도 밝히지 않은 학교는 계산하지 않음. 학년을 밝히지 않았으면 적어 둔 모든 학년으로 계산
  if (!g || g.recalculates !== 'yes' || !(g.years || g.courses || g.weighting || g.plus_minus)) return null
  if (!g.weighting && (g.courses || g.years)) return null // 가중치를 주는지 밝히지 않은 학교는 어림하지 않음
  if ((g.weighting === 'weighted' || g.weighting === 'both') && !g.calc) return null // 가산점 규칙을 숫자로 확인하지 못한 학교는 어림하지 않음
  const [lo, hi] = g.years ? g.years.split('-').map(Number) : [9, 12]
  let uw = 0, bonus = 0, credits = 0, skipped = 0
  // 가산점 상한: 한 해짜리 과목(1학점) = 2학기로 셈
  let capLeft = g.calc?.cap_semesters ?? Infinity
  let capG10 = g.calc?.cap_g10_semesters ?? Infinity
  // 가산점을 받는 최저 성적: +/−를 구분하지 않는 학교는 글자만(C−도 C), 구분하는 학교는 적힌 성적 그대로(C−면 1.7)
  const minPts = g.calc?.min_letter ? (g.plus_minus === 'ignored' ? PLAIN[g.calc.min_letter[0]] : LETTER_POINTS[g.calc.min_letter] ?? PLAIN[g.calc.min_letter[0]]) : 0
  for (const c of [...courses].sort((a, b) => b.grade - a.grade)) {
    const letter = courseLetter(c)
    if (letter === null || c.grade < lo || c.grade > hi) continue
    // core = 영어·수학·과학·사회·외국어만. A-G는 대학 준비 선택 과목(컴퓨터 과학 등)도 들어가므로 체육·자습 같은 비학업 과목만 뺌
    if ((g.courses === 'core' && subjectOf(c) === null) || (g.courses === 'a-g' && NON_ACADEMIC.test(c.name))) { skipped++; continue }
    const cr = c.credits ?? 1
    const pts = g.plus_minus === 'ignored' ? PLAIN[letter[0]] : LETTER_POINTS[letter]
    uw += pts * cr; credits += cr
    if (g.calc && pts >= minPts && pts > 0) {
      const b = c.level === 'ap' || c.level === 'ib' ? g.calc.ap : c.level === 'honors' ? g.calc.honors : 0
      const sem = cr * 2
      if (b > 0 && capLeft >= sem && (c.grade !== 10 || capG10 >= sem)) { bonus += b * cr; capLeft -= sem; if (c.grade === 10) capG10 -= sem }
    }
  }
  if (credits === 0) return null
  const r2 = (n: number) => Math.round(n * 100) / 100
  return { unweighted: r2(uw / credits), weighted: g.calc && g.weighting !== 'unweighted' ? r2((uw + bonus) / credits) : null, counted: credits, skipped }
}
