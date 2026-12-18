import { useState } from 'react'
import { Check, Globe2, Landmark, Settings } from 'lucide-react'
import { gradeName } from '../account/GradeCard'
import { US_STATES } from '../data/usStates'
import { t } from '../i18n'

export type SetupStatus = 'intl' | 'domestic'
const GRADES = [8, 9, 10, 11, 12]

interface Props {
  onSubmit: (status: SetupStatus, grade: number, usState: string | null) => Promise<void>
  onLogout?: () => void
}

// 처음 로그인했을 때 딱 두 가지만 물어봄 — 지원 신분과 학년. 둘 다 설정에서 언제든 바꿀 수 있음
export default function FirstSetup({ onSubmit, onLogout }: Props) {
  const [status, setStatus] = useState<SetupStatus | null>(null)
  const [grade, setGrade] = useState<number | null>(null)
  const [usState, setUsState] = useState('') // 시민권·영주권자만, 선택
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const ready = status !== null && grade !== null

  const submit = async () => {
    if (!ready || saving) return
    setSaving(true)
    setError(false)
    try {
      await onSubmit(status, grade, status === 'domestic' && usState ? usState : null)
    } catch {
      setError(true)
      setSaving(false)
    }
  }

  const options: { value: SetupStatus; icon: typeof Globe2; title: string; sub: string }[] = [
    { value: 'intl', icon: Globe2, title: t('국제학생', 'International student'), sub: t('미국 시민권도 영주권도 없어요. 한국 국적이면 대부분 여기예요.', 'No U.S. citizenship or green card.') },
    { value: 'domestic', icon: Landmark, title: t('미국 시민권·영주권자', 'U.S. citizen or permanent resident'), sub: t('미국 여권이나 영주권(그린카드)이 있어요.', 'I have a U.S. passport or a green card.') },
  ]

  return (
    <div data-first-setup>
      <h1 className="text-2xl font-bold text-gray-900">{t('두 가지만 고르고 시작해요', 'Two quick questions to start')}</h1>
      <p className="mt-2 text-sm leading-relaxed text-gray-600">{t('고른 내용에 맞춰 학교 숫자와 할 일을 보여 드려요.', 'We’ll show school numbers and to-dos that fit your answers.')}</p>
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-blue-50 px-3.5 py-2.5 text-sm text-blue-900">
        <Settings size={16} strokeWidth={2} className="mt-0.5 shrink-0" />
        <span>{t('나중에 설정에서 얼마든지 바꿀 수 있어요.', 'You can change both anytime in Settings.')}</span>
      </p>

      <h2 className="mt-7 text-base font-bold text-gray-900"><span className="mr-1.5 text-blue-600">1</span>{t('어떤 신분으로 지원하나요?', 'How will you apply?')}</h2>
      <p className="mt-1 text-xs text-gray-500">{t('합격률·재정지원·영어 시험 안내가 이 선택에 맞춰 나와요.', 'Admit rates, financial aid and English-test guidance follow this choice.')}</p>
      <div className="mt-3 space-y-2">
        {options.map((o) => {
          const on = status === o.value
          return (
            <button key={o.value} data-status={o.value} onClick={() => setStatus(o.value)} aria-pressed={on} className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-left ${on ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white active:bg-gray-50'}`}>
              <o.icon size={22} strokeWidth={1.9} className={`shrink-0 ${on ? 'text-blue-600' : 'text-gray-400'}`} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-gray-900">{o.title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-gray-500">{o.sub}</span>
              </span>
              {on && <Check size={18} strokeWidth={2.5} className="shrink-0 text-blue-600" />}
            </button>
          )
        })}
      </div>

      {status === 'domestic' && (
        <label data-setup-state className="mt-3 block rounded-xl bg-gray-50 px-3.5 py-3">
          <span className="text-sm font-semibold text-gray-900">{t('어느 주에 살아요? (선택)', 'Which state do you live in? (optional)')}</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-gray-500">{t('고르면 그 주 주립대의 주 거주자 학비와 합격률을 강조해서 보여 줘요.', 'We’ll highlight in-state tuition and admit rates at your state’s public universities.')}</span>
          <select value={usState} onChange={(e) => setUsState(e.target.value)} className="mt-2 w-full rounded-lg border-2 border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-600 focus:outline-none">
            <option value="">{t('나중에 고를게요', 'I’ll choose later')}</option>
            {US_STATES.map(([c, n]) => <option key={c} value={c}>{n} ({c})</option>)}
            <option value="outside">{t('미국 밖에 살아요', 'I live outside the U.S.')}</option>
          </select>
        </label>
      )}

      <h2 className="mt-7 text-base font-bold text-gray-900"><span className="mr-1.5 text-blue-600">2</span>{t('지금 몇 학년인가요?', 'What grade are you in?')}</h2>
      <p className="mt-1 text-xs text-gray-500">{t('미국 학년 기준이에요. 부모님이라면 자녀의 학년을 골라 주세요.', 'U.S. grade level. Parents: pick your child’s grade.')}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {GRADES.map((g) => (
          <button key={g} data-grade={g} onClick={() => setGrade(g)} aria-pressed={grade === g} className={`whitespace-nowrap rounded-full border-2 px-4 py-2 text-sm font-semibold ${grade === g ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-700 active:bg-gray-50'}`}>
            {gradeName(g)}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{t('저장하지 못했어요. 네트워크를 확인하고 다시 눌러 주세요.', 'Couldn’t save. Check your connection and try again.')}</p>}
      <button onClick={() => void submit()} disabled={!ready || saving} className="mt-7 w-full rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white active:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400">
        {saving ? t('저장 중…', 'Saving…') : ready ? t('시작하기', 'Start') : t('두 가지를 골라 주세요', 'Pick both to start')}
      </button>
      {onLogout && <button onClick={onLogout} className="mt-3 w-full py-2 text-center text-xs text-gray-400 underline">{t('다른 계정으로 로그인', 'Use a different account')}</button>}
    </div>
  )
}
