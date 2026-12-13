import data from '../data/domStats.json'

// 미국 학생(시민권·영주권자)용 숫자 — 각 대학 공식 Common Data Set
//  in·out·tot: C1 거주지별 표의 In-State / Out-of-State / Total 칸 [지원, 합격, 입학] (학교가 적은 경우만)
//  ni: 그 표의 International 칸이 비어 있음(국제학생이 다른 주 칸에 섞였을 수 있음)
//  H2 '풀타임 학부생 전체' 열(국제학생 포함): a 학부생 수, d 재정지원을 받은 학생, e need 기반 장학금·그랜트를 받은 학생,
//    h 필요 금액을 전부 채워 받은 학생, i 필요 금액 중 채워 준 평균 비율(%), j 평균 재정지원 패키지($), k 평균 need 기반 장학금($)
//  H2A 같은 열: n 재정 필요가 없는 학생 중 학교 성적 장학금(메리트)을 받은 학생, o 그 평균 금액($)
// 확인 못 한 칸은 비어 있고 화면에 표시하지 않음
type Funnel = [number, number, number]
export interface DomStats {
  y: string; url: string
  in?: Funnel; out?: Funnel; tot?: Funnel; ni?: 1
  a?: number; d?: number; e?: number; h?: number; i?: number; j?: number; k?: number; n?: number; o?: number
}

const DATA = data as unknown as Record<string, DomStats>
export const domStatsFor = (id: number): DomStats | null => DATA[String(id)] ?? null

// 합격률(%) — 지원 30명 이상일 때만
export const funnelRate = (f?: Funnel): number | null => (f && f[0] >= 30 ? (f[1] / f[0]) * 100 : null)

// 풀타임 학부생 중 비율(%) — 학부생 수(a)가 있고 100명 이상일 때만
export const shareOfAll = (st: DomStats | null, v?: number): number | null =>
  st?.a && st.a >= 100 && v != null && v <= st.a ? (v / st.a) * 100 : null
