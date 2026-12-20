import { useEffect } from 'react'
import { X } from 'lucide-react'
import { t } from '../i18n'

// 폰 전용: 화면 아래에서 올라오는 시트 (메뉴·상세). 바깥을 누르거나 Esc로 닫힘. 넓은 화면에서는 쓰지 않음
export default function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden' // 뒤 화면이 같이 밀리지 않게
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [open, onClose])
  if (!open) return null
  return (
    <div data-bottom-sheet className="no-print fixed inset-0 z-[70] md:hidden" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label={t('닫기', 'Close')} onClick={onClose} className="absolute inset-0 h-full w-full bg-black/40" />
      <div className="sheet-up absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-white px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 shadow-2xl">
        <div className="mx-auto h-1 w-10 rounded-full bg-gray-200" />
        <div className="mt-3 flex items-center justify-between">
          <p className="text-base font-bold text-gray-900">{title}</p>
          <button onClick={onClose} aria-label={t('닫기', 'Close')} className="-mr-2 rounded-full p-2 text-gray-500 active:bg-gray-100"><X size={20} strokeWidth={2} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}
