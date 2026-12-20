import { useEffect, useState } from 'react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import type { ProfileRow } from '../lib/profile'
import type { School } from '../lib/types'
import type { Course } from './appData'
import { loadSchools } from '../lib/schoolsCache'
import { loadSchoolPolicy, gpaShort, type SchoolPolicy } from '../lib/schoolPolicy'
import { myPolicyGpa, shortName as nm } from '../board/PolicyDigest'

// 학업 탭: 내 목표 학교 중 GPA를 자기 방식으로 다시 계산하는 학교가 있으면, 그 방식으로 본 내 GPA를 바로 아래에 (같은 방식끼리 묶음)
export default function TargetGpaBox({ courses, profile }: { courses: Course[]; profile: ProfileRow }) {
  const [rows, setRows] = useState<{ s: School; p: SchoolPolicy }[] | null>(null)
  const ids = profile.target_mode === 'schools' ? profile.target_school_ids : []
  useEffect(() => {
    if (ids.length === 0) { setRows([]); return }
    let off = false
    void Promise.all([loadSchools(), loadSchoolPolicy()]).then(([all, map]) => {
      if (!off) setRows(all.filter((s) => ids.includes(s.id)).map((s) => ({ s, p: map.get(s.id) })).filter((x) => x.p) as { s: School; p: SchoolPolicy }[])
    })
    return () => { off = true }
  }, [ids.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!rows) return null
  const groups = new Map<string, { label: string; gpa: number; names: string[] }>()
  for (const { s, p } of rows) {
    const g = myPolicyGpa(courses, p)
    if (g == null) continue
    const label = gpaShort(p.gpa).label.replace(/^[^·]*·\s*/, '')
    const k = `${label}|${g}`
    groups.set(k, { label, gpa: g, names: [...(groups.get(k)?.names ?? []), nm(s)] })
  }
  if (groups.size === 0) return null
  const rest = rows.length - [...groups.values()].reduce((n, g) => n + g.names.length, 0)
  return (
    <div data-target-gpa className="mt-2 rounded-xl border-2 border-gray-200 bg-white px-4 py-3">
      <p className="text-sm font-semibold text-gray-900">{t('목표 학교는 내 GPA를 이렇게 봐요', 'How my target schools see my GPA')}</p>
      <ul className="mt-1.5 divide-y divide-gray-100">
        {[...groups.values()].map((g) => (
          <li key={g.label + g.gpa} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-gray-900">{g.names.join(', ')}</span>
              <span className="block text-[11.5px] leading-snug text-gray-500">{g.label}</span>
            </span>
            <span className="shrink-0 text-lg font-bold tabular-nums text-gray-900">{g.gpa.toFixed(2)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-[11px] leading-relaxed text-gray-400">
        {rest > 0 && t(`나머지 ${rest}곳은 다시 계산하지 않거나 계산법을 밝히지 않았어요. `, `The other ${rest} do not recalculate or do not publish a method. `)}
        {t('학교가 공식적으로 밝힌 방식으로 계산한 참고치예요.', 'Estimates using each school’s published method.')}{' '}
        <button onClick={() => navigate('/app/colleges')} className="font-semibold text-blue-600 underline">{t('학교별 규칙 보기 →', 'See each school’s rules →')}</button>
      </p>
    </div>
  )
}
