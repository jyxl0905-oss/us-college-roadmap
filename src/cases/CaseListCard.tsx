import { UserCheck } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import { useCases } from './admitCases'
import { SchoolTile, idx } from './caseParts'

const MAX = 8 // 작은 칸이라 두 줄까지만, 나머지는 '전체 보기'에서

// 홈 화면 '내 원서' 위의 작은 칸 — 합격 사례가 있는 학교를 로고와 이름으로만. 사례가 없으면 칸 자체가 안 보임
// landing = 로그인 전 첫 화면: 테두리를 첫 화면 카드와 맞추고 로고를 조금 크게
export default function CaseListCard({ className = '', landing = false }: { className?: string; landing?: boolean }) {
  const ids = [...new Set((useCases() ?? []).flatMap((c) => c.data.results.filter((r) => r.result === 'accepted').map((r) => r.school_id)))].filter((id) => idx.has(id))
  if (ids.length === 0) return null
  const shown = ids.slice(0, MAX)
  return (
    <section data-case-list className={`rounded-2xl bg-white ${landing ? 'border-2 border-gray-200 px-3 pb-2.5 pt-3.5' : 'border border-gray-100 p-3'} ${className}`}>
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-gray-900"><UserCheck size={16} strokeWidth={2} className="text-blue-600" />{t('실제 합격 사례', 'Admitted students')}</h2>
        <button onClick={() => navigate('/guide/cases')} className="shrink-0 py-1 text-xs font-medium text-blue-600">{t('전체 보기 →', 'See all →')}</button>
      </div>
      <ul className={`mt-1.5 grid gap-1 ${shown.length <= 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
        {shown.map((id) => (
          <li key={id}><SchoolTile id={id} size={landing ? 44 : 40} onClick={() => navigate(`/guide/cases?school=${id}`)} /></li>
        ))}
      </ul>
    </section>
  )
}
