import { useState } from 'react'
import { ChevronRight, PartyPopper, X } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import { nthLabel } from './nth'
import { useCases } from './admitCases'

// 홈·첫 화면 축하 배너 — 가장 최근 합격 사례로 안내. 닫으면 다음 사례가 올라올 때까지 이 브라우저에서 안 뜸
// always = 로그인 화면용: 닫기 버튼 없이, 전에 닫았어도 항상 보임
const KEY = 'case_notice_closed'
const closedNo = () => { try { return Number(localStorage.getItem(KEY)) || 0 } catch { return 0 } }

export default function CaseNotice({ className = '', always = false }: { className?: string; always?: boolean }) {
  const cases = useCases()
  const [closed, setClosed] = useState(closedNo)
  const no = Math.max(0, ...(cases ?? []).map((c) => c.data.no ?? 0))
  if (no === 0 || (!always && closed >= no)) return null
  const close = () => { try { localStorage.setItem(KEY, String(no)) } catch { /* 저장 못 해도 닫기만 */ } setClosed(no) }
  return (
    <div data-case-notice className={`no-print flex items-center rounded-2xl border-2 border-blue-200 bg-white ${className}`}>
      <button onClick={() => navigate('/guide/cases')} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl py-3 pl-4 text-left">
        <PartyPopper size={20} strokeWidth={2} className="shrink-0 text-blue-600" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-gray-900">{t('축하합니다!', 'Congratulations!')}</span>
          <span className="flex items-center gap-0.5 text-sm font-semibold text-blue-600">{t(`${nthLabel(no)} 합격 사례 보러 가기`, `See admitted student ${nthLabel(no)}`)}<ChevronRight size={15} strokeWidth={2.2} className="shrink-0" /></span>
        </span>
      </button>
      {!always && <button onClick={close} aria-label={t('닫기', 'Close')} className="mr-1.5 shrink-0 rounded-lg p-2 text-gray-400 active:bg-gray-100"><X size={16} /></button>}
    </div>
  )
}
