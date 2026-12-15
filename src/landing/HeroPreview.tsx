import { useState } from 'react'
import { ArrowRight, ClipboardCheck } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import { useReadiness } from '../app/ReadinessCard'
import { bestSat } from '../app/appData'
import { computeGpa } from '../app/gpa'
import { demoStore } from '../demo/demoData'
import { demoProfile, DEMO_USER_ID } from '../demo/demoProfile'
import SchoolLogo from '../browse/SchoolLogo'
import schoolsIndex from '../data/schools.index.json'

// 첫 화면 오른쪽 미리보기 — 로그인하면 보게 될 대시보드를 줄인 모양.
// 숫자는 체험 모드(/demo) 예시 학생의 기록에서 실제와 같은 방식으로 계산 (따로 적어 둔 값 없음)
const names = new Map((schoolsIndex as unknown as { id: number; name: string }[]).map((s) => [s.id, s.name]))

export default function HeroPreview() {
  const [profile] = useState(demoProfile)
  const r = useReadiness(DEMO_USER_ID, profile)
  const rec = demoStore()
  const gpa = computeGpa(rec.courses)
  const sat = bestSat(rec.tests)
  const toefl = rec.tests.find((x) => x.kind === 'toefl')
  const aps = rec.tests.filter((x) => x.kind === 'ap' && x.total !== null)
  if (!r) return null
  const C = 2 * Math.PI * 42
  const stats: [string, string][] = [
    ['GPA', gpa ? gpa.unweighted.toFixed(2) : '—'],
    ['SAT', String(sat?.total ?? '—')],
    ['TOEFL', String(toefl?.total ?? '—')],
    [t('AP 점수', 'AP scores'), aps.map((x) => x.total).join(' · ')],
  ]

  return (
    <div data-hero-preview className="rounded-3xl border-2 border-gray-200 bg-white">
      <div className="flex items-baseline justify-between gap-3 px-5 pt-5 md:px-6">
        <p className="font-bold text-gray-900">{t('로그인하면 보이는 화면', 'What you see after logging in')}</p>
        <p className="shrink-0 text-xs text-gray-500">{t('예시 학생 · 11학년', 'Sample student · grade 11')}</p>
      </div>

      {/* 원서 준비도 */}
      <div className="flex items-center gap-5 px-5 pt-5 md:px-6">
        <div className="relative h-28 w-28 shrink-0" role="img" aria-label={t(`원서 준비도 ${r.pct}%`, `Application readiness ${r.pct}%`)}>
          <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90">
            <circle cx="50" cy="50" r="42" fill="none" strokeWidth="9" className="stroke-gray-400/25" />
            <circle cx="50" cy="50" r="42" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-blue-600" strokeDasharray={C} strokeDashoffset={C * (1 - r.pct / 100)} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[26px] font-extrabold tabular-nums tracking-tight text-gray-900">{r.pct}%</span>
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-lg font-bold text-gray-900"><ClipboardCheck size={20} strokeWidth={2} className="shrink-0 text-blue-600" />{t('원서 준비도', 'Application readiness')}</p>
          <p className="mt-1 text-sm leading-relaxed text-gray-600">{t('성적·활동·에세이를 적을수록 올라가요. 합격 가능성이 아니라, 원서가 얼마나 채워졌는지예요.', 'Goes up as you log grades, activities and essays. It shows how complete your application is, not your chances.')}</p>
        </div>
      </div>

      {/* 먼저 할 일 */}
      <div className="px-5 pt-5 md:px-6">
        <p className="text-xs font-semibold text-gray-500">{t('지금 먼저 할 일', 'What to do first')}</p>
        <ol className="mt-1">
          {r.next.map((i, n) => (
            <li key={i.key} className={`flex items-center gap-3 py-2.5 text-sm text-gray-800 ${n > 0 ? 'border-t border-gray-100' : ''}`}>
              <span className="w-3 shrink-0 font-bold tabular-nums text-blue-600">{n + 1}</span>
              <span className="min-w-0 flex-1">{i.hint || i.label}</span>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-blue-700">+{i.gain}%</span>
            </li>
          ))}
        </ol>
      </div>

      {/* 지금 성적·시험 */}
      <dl className="mx-5 mt-2 grid grid-cols-4 border-y border-gray-100 py-3.5 md:mx-6">
        {stats.map(([k, v], i) => (
          <div key={k} className={i > 0 ? 'border-l border-gray-100 pl-3 md:pl-4' : ''}>
            <dt className="text-[11px] text-gray-500">{k}</dt>
            <dd className="text-lg font-extrabold tabular-nums tracking-tight text-gray-900 md:text-xl">{v}</dd>
          </div>
        ))}
      </dl>

      {/* 목표 학교 + 체험 */}
      <div className="flex items-center justify-between gap-3 px-5 py-4 md:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex shrink-0 gap-1">
            {profile.target_school_ids.slice(0, 5).map((id) => <SchoolLogo key={id} schoolId={id} name={names.get(id) ?? ''} size={24} />)}
          </span>
          <span className="truncate text-xs text-gray-600">{t(`목표 ${profile.target_school_ids.length}곳`, `${profile.target_school_ids.length} targets`)}</span>
        </div>
        <button onClick={() => navigate('/demo')} className="inline-flex shrink-0 items-center gap-1 py-1 text-sm font-semibold text-blue-600">{t('눌러 보기', 'Try it')}<ArrowRight size={15} strokeWidth={2.2} /></button>
      </div>
    </div>
  )
}
