import { ChevronRight, UserCheck } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import { acceptedAt, useCases } from './admitCases'

// 학교 상세 화면용 — 이 학교에 합격한 사례가 있을 때만 보임
export default function SchoolCasesLink({ schoolId }: { schoolId: number }) {
  const n = (useCases() ?? []).filter((c) => acceptedAt(c, schoolId)).length
  if (n === 0) return null
  return (
    <button data-school-cases onClick={() => navigate(`/guide/cases?school=${schoolId}`)} className="flex w-full items-center gap-2 rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-left active:bg-gray-50">
      <UserCheck size={18} strokeWidth={2} className="shrink-0 text-blue-600" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-gray-900">{t(`이 학교 합격 사례 ${n}건`, `${n} admitted student${n === 1 ? '' : 's'} at this school`)}</span>
        <span className="block text-xs text-gray-500">{t('학생이 직접 알려 준 내용 (공식 자료 아님)', 'Shared by students (not official data)')}</span>
      </span>
      <ChevronRight size={17} strokeWidth={2} className="shrink-0 text-gray-400" />
    </button>
  )
}
