import { gradeFromGradYear } from './academics'

// 이 브라우저에서 마지막으로 확인한 학년 — 8월에 학년이 올라갔는지 판단하는 기준
export const seenKey = (userId: string) => `seen_grade_${userId}`

// 사용자가 직접 학년을 바꾼 직후에는 '새 학년' 안내가 뜨지 않도록 기준 학년을 갱신
export function markSeenGrade(userId: string, gradYear: number | null): void {
  if (gradYear) localStorage.setItem(seenKey(userId), String(gradeFromGradYear(gradYear)))
}
