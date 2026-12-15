import { useEffect, useState } from 'react'
import { Backpack, GraduationCap } from 'lucide-react'
import type { ProfileRow } from './lib/profile'
import { gradeFromGradYear } from './lib/academics'
import { seenKey } from './lib/seenGrade'
import { GradeChips } from './account/GradeCard'
import { t } from './i18n'

interface RolloverGateProps {
  userId: string
  profile: ProfileRow
  onProfileChange: (p: ProfileRow) => void
  onGraduate?: () => Promise<void> // 졸업 처리 → 보관 모드
  children: React.ReactNode
}

// 매년 8월 1일 학년 롤오버 — 학년이 올라가면 홈 위에 안내 한 칸만 보여줌 (화면을 막지 않음, 안 눌러도 그대로 사용 가능)
export default function RolloverGate({ userId, profile, onProfileChange, onGraduate, children }: RolloverGateProps) {
  const key = seenKey(userId)
  const rawGrade = profile.grad_year ? gradeFromGradYear(profile.grad_year) : null
  const [seenGrade] = useState(() => Number(localStorage.getItem(key) ?? '0'))
  const [acked, setAcked] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)

  // 첫 방문이면 현재 학년만 기록 (안내 없음)
  useEffect(() => {
    if (rawGrade !== null && seenGrade === 0) localStorage.setItem(key, String(rawGrade))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const show = !profile.graduated && !acked && rawGrade !== null && seenGrade > 0 && rawGrade !== seenGrade
  if (!show) return <>{children}</>

  const over = rawGrade > 12
  const confirm = () => {
    localStorage.setItem(key, String(rawGrade))
    setAcked(true)
  }
  const graduate = async () => {
    setSaving(true)
    try {
      await onGraduate?.()
      confirm()
    } catch {
      alert(t('저장에 실패했어요. 네트워크를 확인하고 다시 시도해 주세요.', 'Save failed. Check your connection and try again.'))
    } finally {
      setSaving(false)
    }
  }
  const main = 'rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white active:bg-blue-700 disabled:opacity-50'

  return (
    <>
      <div className="bg-gray-50">
        <div className="mx-auto max-w-md px-5 pt-5 lg:max-w-5xl">
          <div data-rollover className="rounded-2xl border-2 border-blue-200 bg-white px-4 py-3">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
              <Backpack size={17} strokeWidth={2} className="shrink-0 text-blue-600" />
              {over ? t('졸업연도가 지났어요. 졸업했나요?', 'Your graduation year has passed. Did you graduate?')
                : rawGrade < 9 ? t('학년이 바뀌었어요. 맞나요?', 'Your grade changed. Is that right?')
                : t(`새 학년이에요. 이제 ${rawGrade}학년으로 보여 드려요.`, `New school year. You’re now shown as grade ${rawGrade}.`)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {over && onGraduate
                ? <button disabled={saving} onClick={() => void graduate()} className={`inline-flex items-center gap-1 ${main}`}><GraduationCap size={15} strokeWidth={2} />{t('졸업했어요 (기록 보관)', 'I graduated (keep records)')}</button>
                : <button onClick={confirm} className={main}>{t('확인', 'OK')}</button>}
              <button onClick={() => setEditing((v) => !v)} aria-expanded={editing} className="px-1 text-sm font-medium text-blue-600 underline">{t('학년 고치기', 'Change grade')}</button>
            </div>
            {editing && <div className="mt-2.5"><GradeChips userId={userId} profile={profile} onProfileChange={onProfileChange} onSaved={() => setAcked(true)} /></div>}
          </div>
        </div>
      </div>
      {children}
    </>
  )
}
