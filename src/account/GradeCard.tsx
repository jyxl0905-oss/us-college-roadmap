import { useState } from 'react'
import { GraduationCap } from 'lucide-react'
import { saveProfile, type ProfileRow } from '../lib/profile'
import { currentSchoolYearEnd, gradeFromGradYear } from '../lib/academics'
import { markSeenGrade } from '../lib/seenGrade'
import { tp } from '../lib/role'
import { t } from '../i18n'

// 고를 수 있는 학년 — 8은 '아직 9학년 전'
const GRADES = [8, 9, 10, 11, 12]
export const gradeName = (g: number) => (g < 9 ? t('9학년 전', 'Before 9th') : t(`${g}학년`, `Grade ${g}`))

interface Props {
  userId: string
  profile: ProfileRow
  onProfileChange: (p: ProfileRow) => void
}

// 학년 고르기 버튼 줄 — 설문 없이 언제든 바꿀 수 있음. 졸업연도는 학년으로 자동 계산
export function GradeChips({ userId, profile, onProfileChange, onSaved }: Props & { onSaved?: (grade: number) => void }) {
  const [saving, setSaving] = useState(false)
  const now = profile.grad_year != null && !profile.graduated ? Math.max(8, gradeFromGradYear(profile.grad_year)) : null
  const pick = async (g: number) => {
    if (saving || g === now) return
    const gradYear = currentSchoolYearEnd() + (12 - g)
    const next: ProfileRow = { ...profile, grad_year: gradYear, graduated: false }
    setSaving(true)
    try {
      await saveProfile(userId, next)
      markSeenGrade(userId, gradYear) // 직접 바꾼 학년이라 '새 학년' 확인 창은 띄우지 않음
      onProfileChange(next)
      onSaved?.(g)
    } catch {
      alert(t('저장에 실패했어요. 네트워크를 확인하고 다시 시도해 주세요.', 'Save failed. Check your connection and try again.'))
    } finally {
      setSaving(false)
    }
  }
  return (
    <div data-grade-chips className="flex flex-wrap gap-1.5">
      {GRADES.map((g) => (
        <button key={g} disabled={saving} onClick={() => void pick(g)} aria-pressed={now === g} className={`whitespace-nowrap rounded-full border-2 px-3 py-1.5 text-sm font-semibold disabled:opacity-50 ${now === g ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-700 active:bg-gray-50'}`}>
          {gradeName(g)}
        </button>
      ))}
    </div>
  )
}

// 학년 칸 — 아직 모르면 바로 고르게, 알면 '지금 ○학년 · 바꾸기' 한 줄
export default function GradeCard({ why, className = '', onSaved, ...p }: Props & { why?: string; className?: string; onSaved?: (grade: number) => void }) {
  const [open, setOpen] = useState(false)
  const known = p.profile.grad_year != null
  const g = known ? gradeFromGradYear(p.profile.grad_year!) : null
  return (
    <div data-grade-card className={`rounded-xl border-2 px-4 py-3 ${known ? 'border-gray-200 bg-white' : 'border-blue-200 bg-blue-50'} ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
          <GraduationCap size={16} strokeWidth={2} className="shrink-0" />
          {g === null ? tp('지금 몇 학년이에요?', '자녀는 지금 몇 학년이에요?', 'What grade are you in?', 'What grade is your child in?')
            : g > 12 || p.profile.graduated ? t('졸업', 'Graduated')
            : <>{t('지금', 'Now')} {gradeName(g)}</>}
        </p>
        {known && <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="shrink-0 text-sm font-medium text-blue-600 underline">{open ? t('닫기', 'Close') : t('학년 바꾸기', 'Change grade')}</button>}
      </div>
      {!known && why && <p className="mt-0.5 text-xs text-gray-500">{why}</p>}
      {(!known || open) && <div className="mt-2.5"><GradeChips {...p} onSaved={(x) => { setOpen(false); onSaved?.(x) }} /></div>}
    </div>
  )
}
