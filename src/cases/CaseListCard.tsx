import { ChevronRight, UserCheck } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import { majorLabel } from '../data/majors'
import schoolsIndex from '../data/schools.index.json'
import SchoolLogo from '../browse/SchoolLogo'
import { useCases } from './admitCases'

const idx = new Map((schoolsIndex as unknown as { id: number; name: string; name_ko: string | null }[]).map((s) => [s.id, s]))
const MAX = 3 // 작은 칸이라 최근 3건만, 나머지는 '전체 보기'에서

// 홈 화면 '내 원서' 위의 작은 목록 — 실제 합격 사례를 한 줄씩. 사례가 없으면 칸 자체가 안 보임
export default function CaseListCard({ className = '' }: { className?: string }) {
  const cases = (useCases() ?? []).flatMap((c) => {
    const won = c.data.results.filter((r) => r.result === 'accepted')
    const r = won.find((x) => x.enrolled) ?? won[0]
    const s = r && idx.get(r.school_id)
    return s ? [{ c, r, s }] : []
  })
  if (cases.length === 0) return null
  return (
    <section data-case-list className={`rounded-2xl border border-gray-100 bg-white p-3 ${className}`}>
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-gray-900"><UserCheck size={16} strokeWidth={2} className="text-blue-600" />{t('실제 합격 사례', 'Admitted students')}</h2>
        <button onClick={() => navigate('/guide/cases')} className="shrink-0 py-1 text-xs font-medium text-blue-600">{t('전체 보기 →', 'See all →')}</button>
      </div>
      <ul className="mt-1">
        {cases.slice(0, MAX).map(({ c, r, s }) => (
          <li key={c.id}>
            <button onClick={() => navigate(`/guide/cases?school=${s.id}`)} className="flex w-full items-center gap-2.5 rounded-lg px-1 py-1.5 text-left hover:bg-gray-50 active:bg-gray-50">
              <SchoolLogo schoolId={s.id} name={s.name} size={26} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-gray-900">{t(s.name_ko ?? s.name, s.name)}</span>
                {c.data.major && <span className="block truncate text-[11px] text-gray-500">{majorLabel(c.data.major)}</span>}
              </span>
              <span className="shrink-0 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-800">{r.round ? `${r.round} ` : ''}{t('합격', 'Accepted')}</span>
              <ChevronRight size={15} strokeWidth={2} className="shrink-0 text-gray-400" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
