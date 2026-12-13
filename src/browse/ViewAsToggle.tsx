import { t } from '../i18n'
import { Globe2, Landmark } from 'lucide-react'
import type { ViewAs } from '../lib/viewAs'

// 국제학생용 / 시민권·영주권자용 보기 전환
export default function ViewAsToggle({ value, onChange }: { value: ViewAs; onChange: (v: ViewAs) => void }) {
  const opts: [ViewAs, string, typeof Globe2][] = [
    ['intl', t('국제학생용', 'International'), Globe2],
    ['domestic', t('시민권·영주권자용', 'U.S. citizen / PR'), Landmark],
  ]
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-gray-500">{t('어느 기준으로 볼까요?', 'View numbers for')}</p>
      <div role="tablist" aria-label={t('보는 기준', 'View as')} className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
        {opts.map(([v, label, Icon]) => (
          <button
            key={v}
            role="tab"
            aria-selected={value === v}
            data-view={v}
            onClick={() => onChange(v)}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold transition-colors ${value === v ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <Icon size={15} strokeWidth={2} />{label}
          </button>
        ))}
      </div>
    </div>
  )
}
