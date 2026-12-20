import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { t } from '../i18n'

// 긴 목록을 처음엔 조금만 보여 주고 '더 보기'로 이어 보기 — 폰에서 끝없이 내려야 하는 화면을 줄임.
// 검색·필터가 바뀌면(resetKey) 다시 처음 개수로 돌아감
export function useShowMore<T>(list: T[], step: number, resetKey: unknown = '', unit = '곳') {
  const [shown, setShown] = useState(step)
  useEffect(() => { setShown(step) }, [resetKey, step])
  const left = list.length - shown
  const more = left > 0 ? (
    <button data-show-more onClick={() => setShown((n) => n + step)} className="flex w-full items-center justify-center gap-1 rounded-xl border-2 border-gray-200 bg-white py-3 text-sm font-semibold text-gray-700 active:bg-gray-50">
      {t(`더 보기 (${left}${unit} 남음)`, `Show more (${left} left)`)}<ChevronDown size={16} />
    </button>
  ) : null
  return { visible: left > 0 ? list.slice(0, shown) : list, more }
}
