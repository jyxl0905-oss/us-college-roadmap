import { BarChart3 } from 'lucide-react'
import { t } from '../i18n'
import type { ProfileRow } from '../lib/profile'
import GradeCard from '../account/GradeCard'

// 시즌 리포트 첫 진입 — 설문 없이 학년 하나만 고르면 바로 열림 (체크리스트가 학년별이라 학년만은 필요). 12문항 설문은 선택.
export default function ReportGate({ userId, profile, onProfileChange, onStart }: { userId: string; profile: ProfileRow; onProfileChange: (p: ProfileRow) => void; onStart: () => void }) {
  return (
    <div className="mx-auto max-w-md px-5 py-8">
      <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900"><BarChart3 size={22} strokeWidth={2} className="text-blue-600" />{t('시즌 리포트', 'Season report')}</h1>
      <p className="mt-2 text-sm leading-relaxed text-gray-600">{t('학년만 고르면 이번 시즌 체크리스트와 6축 밸런스가 바로 열려요.', 'Just pick your grade to open this season’s checklist and 6-axis balance.')}</p>
      <GradeCard userId={userId} profile={profile} onProfileChange={onProfileChange} className="mt-5" why={t('미국 학년 기준이에요. 나중에 설정에서 바꿀 수 있어요.', 'U.S. grade level. You can change it later in Settings.')} />
      <button onClick={onStart} className="mt-5 w-full text-center text-sm text-gray-500 underline">
        {t('전공·성적까지 설문으로 한 번에 적기 (선택, 약 5분)', 'Or fill in major and academics with a survey (optional, about 5 min)')}
      </button>
    </div>
  )
}
