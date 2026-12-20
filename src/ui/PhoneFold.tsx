import { useEffect, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

// 폰 화면인지 (Tailwind md 미만). 넓은 화면 배치는 그대로 두고 폰에서만 다르게 그릴 때 씀
export function usePhone(): boolean {
  const q = '(max-width: 767px)'
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setPhone(m.matches)
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return phone
}

// 폰에서만 접히는 칸 — 긴 화면을 '제목 줄 목록'으로 줄이고, 누른 것만 펼침.
// 넓은 화면·인쇄에서는 제목 줄 없이 내용이 그대로 보임. 내용이 비면(자료 없음) 칸 전체가 사라짐 (index.css .phone-fold)
export function PhoneFold({ title, icon, note, children, className = '', defaultOpen = false }: { title: string; icon?: ReactNode; note?: string | null; children: ReactNode; className?: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div data-phone-fold className={`phone-fold ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`no-print flex w-full items-center gap-2.5 rounded-xl border-2 bg-white px-4 py-3.5 text-left active:bg-gray-50 md:hidden ${open ? 'border-gray-900' : 'border-gray-200'}`}
      >
        {icon && <span className="shrink-0 text-blue-600">{icon}</span>}
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-gray-900">{title}</span>
          {note && <span className="mt-0.5 block truncate text-xs text-gray-500">{note}</span>}
        </span>
        <ChevronDown size={18} strokeWidth={2.2} className={`shrink-0 text-gray-400 ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className={`phone-fold-body phone-detail ${open ? 'is-open max-md:mt-2' : ''}`}>{children}</div>
    </div>
  )
}
