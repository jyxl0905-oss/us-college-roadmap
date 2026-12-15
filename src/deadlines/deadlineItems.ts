import type { School } from '../lib/types'
import { currentSchoolYearEnd } from '../lib/academics'

// 마감 달력에 그릴 항목. 사이트의 마감 정보는 '11월 초' 같은 시기뿐이라 그 기간 전체를 띠로 칠하고,
// 학생이 직접 적은 마감일만 하루짜리로 정확히 표시한다 (날짜를 지어내지 않음)
export type PlanType = 'ED' | 'EA' | 'REA' | 'ED II' | 'RD'
export interface CalItem {
  id: string
  school: School
  plan: PlanType | null // null = 지원 방식을 정하지 않고 날짜만 적은 경우
  timing: string | null // DB 원문 시기
  start: string // YYYY-MM-DD
  end: string
  exact: boolean // 학생이 직접 적은 날짜
  priority: boolean // 롤링 학교의 우선 마감·장학금 우선 검토 시기
}

export const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
export const daysIn = (y: number, m: number) => new Date(y, m, 0).getDate()
export const todayIso = () => { const d = new Date(); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()) }

// 내가 지원하는 입시의 봄 연도 (졸업하는 해). 졸업 연도를 모르면 이번 입시
export const cycleEndYear = (gradYear: number | null) => gradYear ?? currentSchoolYearEnd()

// '11월 초' → 그 시기의 시작일·끝일. 초 1~10일, 중순 11~20일, 말 21일~말일
export function timingRange(timing: string, plan: PlanType, endYear: number): { start: string; end: string } | null {
  const m = timing.match(/(\d{1,2})월\s*(초|중순|말)?/)
  if (!m) return null
  const month = Number(m[1])
  if (month < 1 || month > 12) return null
  // 가을에 시작해 다음 해 여름까지. 정시(RD) 8월 마감은 입학 직전 8월
  const year = month >= 9 || (month === 8 && plan !== 'RD') ? endYear - 1 : endYear
  const last = daysIn(year, month)
  const [a, b] = m[2] === '초' ? [1, 10] : m[2] === '중순' ? [11, 20] : m[2] === '말' ? [21, last] : [1, last]
  return { start: iso(year, month, a), end: iso(year, month, b) }
}

// 한 달치 띠: 같은 시기·같은 지원 방식은 한 줄로 묶음 (학교가 많아도 달력이 길어지지 않게)
export interface Band { key: string; plan: PlanType | null; start: string; end: string; exact: boolean; priority: boolean; items: CalItem[] }
const PLAN_ORDER: (PlanType | null)[] = ['ED', 'REA', 'EA', 'ED II', 'RD', null]
export function bandsOf(items: CalItem[]): Band[] {
  const map = new Map<string, Band>()
  for (const i of items) {
    const key = [i.start, i.end, i.plan, i.exact ? 'x' : '', i.priority ? 'p' : ''].join('|')
    const b = map.get(key)
    if (b) b.items.push(i)
    else map.set(key, { key, plan: i.plan, start: i.start, end: i.end, exact: i.exact, priority: i.priority, items: [i] })
  }
  return [...map.values()].sort((a, b) => a.start.localeCompare(b.start) || Number(b.exact) - Number(a.exact) || PLAN_ORDER.indexOf(a.plan) - PLAN_ORDER.indexOf(b.plan))
}
