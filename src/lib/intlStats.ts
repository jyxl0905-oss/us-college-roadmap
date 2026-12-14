import data from '../data/intlStats.json'
import type { School } from './types'
import { domStatsFor } from './domStats'

// 국제학생(CDS 용어: Nonresidents) 숫자 — 각 대학 공식 Common Data Set
//  app·adm·enr: C1 거주지별 표의 International 칸(학교가 적은 경우만) — 신입생 지원·합격·입학
//  fy·ug: B2 Nonresidents 줄 — 학위과정 신입생 / 학부 전체
// 확인 못 한 칸은 비어 있고 화면에 표시하지 않음
export interface IntlStats { y: string; app?: number; adm?: number; enr?: number; fy?: number; ug?: number; url: string }

const DATA = data as Record<string, IntlStats>
export const intlStatsFor = (id: number): IntlStats | null => DATA[String(id)] ?? null

// 국제학생 합격률(%) — 지원·합격 인원이 둘 다 있을 때만
export function intlAdmitRate(st: IntlStats | null): number | null {
  if (!st || !st.app || st.adm == null || st.app < 30) return null
  return (st.adm / st.app) * 100
}

// 학교 재정지원·장학금(CDS H6: need 기반 + 메리트)을 받은 학부 국제학생 비율
// H6(지원받은 인원)과 B2(학부 국제학생 수)의 기준 연도가 1년 넘게 차이 나거나, 100%를 넘거나, 학부 국제학생이 30명 미만이면 계산하지 않음
export function intlAidShare(s: Pick<School, 'intl_aid_count' | 'intl_aid_year'>, st: IntlStats | null): { pct: number; aided: number; total: number } | null {
  const aided = s.intl_aid_count
  if (!st?.ug || aided == null || aided <= 0) return null
  const ay = s.intl_aid_year ? Number(s.intl_aid_year.slice(0, 4)) : NaN
  const sy = Number(st.y.slice(0, 4))
  if (!Number.isFinite(ay) || Math.abs(ay - sy) > 1) return null
  if (aided > st.ug || st.ug < 30) return null // 인원이 너무 적으면 비율이 오해를 부름
  return { pct: (aided / st.ug) * 100, aided, total: st.ug }
}

// 학부생 중 국제학생 비율(%) — 학부 국제학생 수(B2 Nonresidents)를 풀타임 학부생 수(H2)로 나눈 값
// 같은 연도 자료가 둘 다 있을 때만 계산. 분모가 풀타임 학생만이라 실제보다 조금 높게 나올 수 있어 화면에는 '약'으로 표시
export function intlUgShare(id: number): number | null {
  const st = intlStatsFor(id)
  const d = domStatsFor(id)
  if (!st?.ug || !d?.a || d.y !== st.y || d.a < 100 || st.ug > d.a) return null
  return (st.ug / d.a) * 100
}
