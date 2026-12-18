import { useState } from 'react'
import { Bot, X } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'

// 새 기능 안내 — AI 입시 컨설턴트(/guide/ai). 닫거나 한 번 눌러 들어가면 이 브라우저에서 다시 안 뜸
const KEY = 'ai_kit_notice_seen'
const seen = () => { try { return !!localStorage.getItem(KEY) } catch { return true } }

export default function AiKitNotice({ className = '' }: { className?: string }) {
  const [show, setShow] = useState(() => !seen())
  if (!show) return null
  const done = () => { try { localStorage.setItem(KEY, '1') } catch { /* 저장 못 해도 닫기만 */ } setShow(false) }
  return (
    <div data-ai-kit-notice className={`no-print relative rounded-2xl border-2 border-blue-200 bg-white px-4 py-3.5 ${className}`}>
      <button onClick={done} aria-label={t('닫기', 'Close')} className="absolute right-2 top-2 rounded-lg p-1.5 text-gray-400 active:bg-gray-100"><X size={16} /></button>
      <p className="flex items-center gap-1.5 pr-8 text-sm font-semibold text-gray-900"><Bot size={16} strokeWidth={2} className="text-blue-600" />{t('새로 생겼어요 · AI 컨설턴트 자료 (ChatGPT·Claude용)', 'New · AI counselor kit (for ChatGPT, Claude)')}</p>
      <p className="mt-1 text-sm leading-relaxed text-gray-600">
        {t('ChatGPT·Gemini·Claude에 넣으면 입시 컨설턴트처럼 상담해 주는 지침을 무료로 받을 수 있어요. 복사해서 붙여 넣기만 하면 돼요.', 'Free instructions that make ChatGPT, Gemini or Claude counsel you like an admissions counselor. Just copy and paste.')}
      </p>
      <button onClick={() => { done(); navigate('/guide/ai') }} className="mt-2.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white active:bg-blue-700">{t('설치하는 법 보기', 'See how to set it up')}</button>
    </div>
  )
}
