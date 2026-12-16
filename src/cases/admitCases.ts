import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { PlanType } from '../deadlines/deadlineItems'

// 합격 사례 — 학생이 직접 알려 주고 게시에 동의한 내용만. 공식 자료가 아니므로 학교 데이터와 섞지 않음
// 학교·전공·신분만 있어도 카드가 되고, 나머지 칸은 학생이 알려 준 것만 나중에 더함 (없는 칸은 화면에서 숨김)
export type KE = [string, string] // [한국어, 영어]
export type CaseResult = 'accepted' | 'waitlisted' | 'deferred' | 'rejected'
// 전공·분야 순위 — 발표한 곳·연도판·출처 링크가 모두 있을 때만
// 학교 순위는 학교 표의 US News 값을 쓰고, US News가 순위를 매기지 않는 학교(미술·디자인 등)만 school_rank에 다른 발표 기관 값을 넣음
export interface SourcedRank { rank: number; of?: number; publisher: string; edition: number; url: string; note?: KE }
export interface CaseData {
  no?: number // 몇 번째 사례자인지 (카드 맨 위 '첫 번째 합격 사례자')
  entry_year: number // 입학 연도
  status?: 'intl' | 'domestic'
  korean?: boolean // 한국 국적 국제학생
  hs_type?: KE // 학교 유형만 (이름 금지)
  major?: string // majors.ts의 전공 키
  major_name?: KE // 사이트 전공 목록에 없는 전공 이름 (있으면 major보다 먼저 보여 줌)
  results: { school_id: number; round?: PlanType | 'Rolling'; result: CaseResult; enrolled?: boolean; major_rank?: SourcedRank; school_rank?: SourcedRank & { label: KE } }[]
  started?: KE // 원서·에세이를 쓰기 시작한 시기 ('11학년 여름' 처럼 시즌 단위)
  gpa?: KE
  gpa_uw?: string // 전체 unweighted. 학생이 알려 준 표기 그대로 ('3.98')
  gpa_w?: string // 전체 weighted
  gpa_by_grade?: { grade: number; w?: string; uw?: string }[]
  tests?: string // 'SAT 1500' 처럼
  sat_not_submitted?: boolean // SAT를 안 냈다고 학생이 알려 준 경우만
  ap_count?: number
  ap_names?: string[] // 과목 이름 (알려 준 것만, ap_count보다 적을 수 있음)
  english?: string // 'TOEFL 110' 처럼
  courses?: KE
  activities?: KE[]
  honors?: KE[]
  essay?: KE
  tip?: KE // 학생이 말한 도움 된 점
}
// data = 누구나 보는 기본 정보(학교·전공·신분·시작 시기), detail = 로그인한 사람만 보는 칸(성적·활동 등)
// detail은 화면에서만 숨기는 게 아니라 DB 권한으로 막혀 있음: 비로그인으로 조회하면 오류가 나므로 로그인했을 때만 요청
export interface AdmitCase { id: number; data: CaseData; has_detail: boolean; detail?: Partial<CaseData> | null }

const cache: Partial<Record<'basic' | 'full', Promise<AdmitCase[]>>> = {}
export function loadCases(full = false): Promise<AdmitCase[]> {
  // 개발 전용: 주소에 casetest가 있으면 화면 확인용 자리 표시 글로 채움 (프로덕션 빌드에서 제거됨)
  if (import.meta.env.DEV && window.location.search.includes('casetest')) return import('./devCases').then((m) => m.devCases.map((c) => (full ? c : { ...c, detail: undefined })))
  const key = full ? 'full' : 'basic'
  const fetchCases = async (): Promise<AdmitCase[]> => {
    if (!supabase) return []
    const { data, error } = await supabase.from('admit_cases').select(full ? 'id, data, has_detail, detail' : 'id, data, has_detail').order('sort_order').order('id', { ascending: false })
    if (error) { delete cache[key]; return [] }
    return (data ?? []) as unknown as AdmitCase[]
  }
  return (cache[key] ??= fetchCases().catch(() => { delete cache[key]; return [] }))
}

// null = 불러오는 중
export function useCases(enabled = true, full = false): AdmitCase[] | null {
  const [cases, setCases] = useState<AdmitCase[] | null>(null)
  useEffect(() => {
    if (!enabled) return
    let alive = true
    loadCases(full).then((c) => { if (alive) setCases(c) })
    return () => { alive = false }
  }, [enabled, full])
  return cases
}

// 합격한 학교 한 곳 (진학한 곳 우선)
export const mainResult = (c: AdmitCase) => c.data.results.find((r) => r.enrolled) ?? c.data.results.find((r) => r.result === 'accepted') ?? c.data.results[0]
export const acceptedAt = (c: AdmitCase, schoolId: number) => c.data.results.some((r) => r.school_id === schoolId && r.result === 'accepted')
