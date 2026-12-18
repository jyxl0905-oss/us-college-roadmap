import { bilingual, t } from '../i18n'
import type { Season } from './types'

// 학년도 롤오버 기준: 매년 8월 1일
// 예) 2026-08-04 기준 → 2026-27 학년도 → Class of 2027이면 12학년
export function currentSchoolYearEnd(now: Date = new Date()): number {
  const year = now.getFullYear()
  return now.getMonth() + 1 >= 8 ? year + 1 : year
}

// Class of {gradYear} 학생의 현재 학년 (9~12 밖이면 그대로 반환해 호출부에서 처리)
export function gradeFromGradYear(gradYear: number, now: Date = new Date()): number {
  return 12 - (gradYear - currentSchoolYearEnd(now))
}

export function currentSeason(now: Date = new Date()): Season {
  const month = now.getMonth() + 1
  if (month >= 8) return 'fall'
  if (month <= 5) return 'spring'
  return 'summer'
}

// user_checks.season_label용 식별자 (예: '2026-fall')
export function currentSeasonLabel(now: Date = new Date()): string {
  return `${now.getFullYear()}-${currentSeason(now)}`
}

// 리포트 푸터용 다음 체크인 안내
export function nextCheckinKo(now: Date = new Date()): string {
  const season = currentSeason(now)
  const y = now.getFullYear()
  if (season === 'fall') return t(`${y + 1}년 1월 (Spring 시즌)`, `January ${y + 1} (Spring season)`)
  if (season === 'spring') return t(`${y}년 6월 (Summer 시즌)`, `June ${y} (Summer season)`)
  return t(`${y}년 8월 (Fall 시즌)`, `August ${y} (Fall season)`)
}

export const seasonLabelKo: Record<Season, string> = bilingual<Season>(
  { fall: 'Fall (가을)', spring: 'Spring (봄)', summer: 'Summer (여름)' },
  { fall: 'Fall', spring: 'Spring', summer: 'Summer' },
)

// 마감 시기 문자열('11월 초') → 언어별 표시 ('early Nov'). 형식이 다르면 원문 그대로
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// 영어 시기 표기만 필요할 때 (롤링 안내 문구 등)
function timingLabelEn(raw: string): string {
  const m = raw.match(/^(\d{1,2})월\s*(초|중순|말)?$/)
  const month = m ? MONTHS_EN[Number(m[1]) - 1] : undefined
  if (!m || !month) return raw
  const part = m[2] === '초' ? 'early ' : m[2] === '중순' ? 'mid-' : m[2] === '말' ? 'late ' : ''
  return `${part}${month}`
}

export function timingLabel(raw: string | null | undefined): string | null {
  if (!raw) return null
  // 롤링 (예: '롤링 (마감일 없음, 12월 초 장학금 우선 검토)')
  if (raw.startsWith('롤링')) {
    const inner = raw.match(/(\d{1,2})월\s*(초|중순|말)/)
    if (!inner) return t(raw, 'Rolling (no deadline)')
    const kind = raw.includes('장학금') ? 'scholarship priority review' : 'priority deadline'
    return t(raw, `Rolling (no deadline; ${kind} ${timingLabelEn(inner[0])})`)
  }
  const m = raw.match(/^(\d{1,2})월\s*(초|중순|말)?$/)
  if (!m) {
    // 기간·여러 시기가 섞인 글 (예: '12월 초~1월 초', '2월 초~중순(RD)') — 영어 화면에서는 시기 낱말만 영어로 바꿈
    if (!/\d{1,2}월/.test(raw)) return raw
    let month = ''
    const en = raw
      .replace(/(\d{1,2})월\s*(초|중순|말)?|~\s*(초|중순|말)/g, (_all, mo: string | undefined, part: string | undefined, part2: string | undefined) => {
        if (mo) month = MONTHS_EN[Number(mo) - 1] ?? month
        const p = part ?? part2
        const prefix = p === '초' ? 'early ' : p === '중순' ? 'mid-' : p === '말' ? 'late ' : ''
        return `${mo ? '' : '~'}${prefix}${month}`
      })
      .replace(/\s*~\s*/g, '–')
      .replace(/([A-Za-z])\(/g, '$1 (')
    return t(raw, en)
  }
  const month = MONTHS_EN[Number(m[1]) - 1]
  if (!month) return raw
  const part = m[2] === '초' ? 'early ' : m[2] === '중순' ? 'mid-' : m[2] === '말' ? 'late ' : ''
  return t(raw, `${part}${month}`)
}
