import { useState } from 'react'
import { ChevronRight, X } from 'lucide-react'
import { currentSeasonLabel } from '../lib/academics'
import { clearCheckinPending, isCheckinPending } from '../lib/checkinPending'
import { navigate } from '../lib/router'
import { t } from '../i18n'

// 홈의 시즌 리포트 칸 아래 한 줄 — 새 시즌에 처음 들어왔을 때만. 닫으면 이번 시즌에는 다시 안 뜸(리포트 목록에서 언제든 가능)
export default function CheckinHint({ userId }: { userId: string }) {
  const [show, setShow] = useState(() => isCheckinPending(userId, currentSeasonLabel()))
  if (!show) return null
  return (
    <div data-checkin-hint className="mt-2 flex items-center rounded-xl border border-gray-200 bg-white">
      <button onClick={() => navigate('/checkin')} className="flex min-w-0 flex-1 items-center gap-0.5 py-2.5 pl-4 text-left text-sm text-gray-600">
        {t('지난 시즌 못 한 항목 정리하기 (선택)', 'Review last season’s unfinished items (optional)')}<ChevronRight size={15} strokeWidth={2} className="shrink-0 text-gray-400" />
      </button>
      <button onClick={() => { clearCheckinPending(userId); setShow(false) }} aria-label={t('닫기', 'Close')} className="mr-1 shrink-0 rounded-lg p-2 text-gray-400 active:bg-gray-100"><X size={15} /></button>
    </div>
  )
}
