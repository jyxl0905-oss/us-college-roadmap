import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { PlanType } from '../deadlines/deadlineItems'

// 합격 사례 — 학생이 직접 알려 주고 게시에 동의한 내용만. 공식 자료가 아니므로 학교 데이터와 섞지 않음
// 학교·전공·신분만 있어도 카드가 되고, 나머지 칸은 학생이 알려 준 것만 나중에 더함 (없는 칸은 화면에서 숨김)
export type KE = [string, string] // [한국어, 영어]
export type CaseResult = 'accepted' | 'waitlisted' | 'deferred' | 'rejected'
export interface CaseData {
  no?: number // 몇 번째 사례자인지 (카드 맨 위 '첫 번째 합격 사례자')
  entry_year: number // 입학 연도
  status?: 'intl' | 'domestic'
  korean?: boolean // 한국 국적 국제학생
  hs_type?: KE // 학교 유형만 (이름 금지)
  major?: string // majors.ts의 전공 키
  results: { school_id: number; round?: PlanType | 'Rolling'; result: CaseResult; enrolled?: boolean }[]
  started?: KE // 원서·에세이를 쓰기 시작한 시기 ('11학년 여름' 처럼 시즌 단위)
  gpa?: KE
  tests?: string // 'SAT 1500' 처럼
  english?: string // 'TOEFL 110' 처럼
  courses?: KE
  activities?: KE[]
  honors?: KE[]
  essay?: KE
  tip?: KE // 학생이 말한 도움 된 점
}
export interface AdmitCase { id: number; data: CaseData }

let cache: Promise<AdmitCase[]> | null = null
export function loadCases(): Promise<AdmitCase[]> {
  // 개발 전용: 주소에 casetest가 있으면 화면 확인용 자리 표시 글로 채움 (프로덕션 빌드에서 제거됨)
  if (import.meta.env.DEV && window.location.search.includes('casetest')) return import('./devCases').then((m) => m.devCases)
  if (!cache) cache = (async () => {
    if (!supabase) return []
    const { data, error } = await supabase.from('admit_cases').select('id, data').order('sort_order').order('id', { ascending: false })
    if (error) { cache = null; return [] }
    return (data ?? []) as AdmitCase[]
  })().catch(() => { cache = null; return [] })
  return cache
}

// null = 불러오는 중
export function useCases(enabled = true): AdmitCase[] | null {
  const [cases, setCases] = useState<AdmitCase[] | null>(null)
  useEffect(() => {
    if (!enabled) return
    let alive = true
    loadCases().then((c) => { if (alive) setCases(c) })
    return () => { alive = false }
  }, [enabled])
  return cases
}

export const acceptedAt = (c: AdmitCase, schoolId: number) => c.data.results.some((r) => r.school_id === schoolId && r.result === 'accepted')
