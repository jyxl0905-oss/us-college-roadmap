import { useEffect, useState } from 'react'
import { FileText } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { navigate } from '../lib/router'
import { t } from '../i18n'
import { appTabs, TAB_ICONS } from '../app/AppShell'
import type { ReadyResult } from '../app/readiness'

// 데스크톱 리포트 사이드 패널 — 내 원서(가상 Common App) 각 탭의 기록 수와 바로가기.
// "굳이 눌러 들어가지 않는다"는 피드백에 대한 답: 리포트 옆에 항상 보이게.
// todo(원서 준비도)가 있으면 '먼저 할 일'이 있는 탭에 작은 "할 일" 표시를 붙임
// compact: 대시보드 맨 위 줄용 — 줄을 낮추고, 아래 큰 버튼 대신 제목 옆 '열기 →'
export default function QuickAppPanel({ userId, todo, className = '', compact = false }: { userId: string; todo?: ReadyResult | null; className?: string; compact?: boolean }) {
  const [counts, setCounts] = useState<Record<string, number> | null>(null)
  const [scoreDue, setScoreDue] = useState(false) // 응시 예정일이 지났는데 점수를 안 적은 시험

  useEffect(() => {
    if (!supabase) return
    const head = (table: string) =>
      supabase!.from(table).select('*', { count: 'exact', head: true }).eq('user_id', userId)
    Promise.all([
      head('plans'), head('activities'), head('test_scores'), head('courses'), head('applications'), head('essays'), head('honors'),
    ]).then(([pl, ac, ts, co, ap, es, ho]) => {
      setCounts({
        plans: pl.count ?? 0,
        activities: (ac.count ?? 0),
        honors: ho.count ?? 0,
        testing: ts.count ?? 0,
        education: co.count ?? 0,
        colleges: ap.count ?? 0,
        writing: es.count ?? 0,
      })
    })
    supabase.from('test_scores').select('*', { count: 'exact', head: true }).eq('user_id', userId).is('total', null).lte('taken_on', new Date().toLocaleDateString('sv-SE'))
      .then(({ count }) => setScoreDue((count ?? 0) > 0), () => { /* 표시만 생략 */ })
  }, [userId])

  // 탭 경로 → 할 일 한 줄 (목표 학교 고르기는 '목표 학교' 줄에 표시)
  const todos = new Map<string, string>()
  for (const i of todo?.next ?? []) { const path = i.path === '/schools' ? '/targets' : i.path; if (!todos.has(path)) todos.set(path, i.hint || i.label) }
  if (scoreDue) todos.set('/app/testing', t('본 시험의 점수 적기', 'Add the score for a test you took'))

  const rows = appTabs.filter((tab) => tab.key !== 'home')
  const countFor = (key: string): string => {
    if (!counts) return ''
    if (key === 'activities') return String(counts.activities + counts.honors)
    if (key === 'targets') return '' // 목표 학교는 바로가기 줄 — 개수는 그 화면에서
    return String(counts[key] ?? 0)
  }

  return (
    <div className={`flex flex-col rounded-2xl border-2 border-blue-200 bg-white p-4 ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="flex items-center gap-1.5 font-semibold text-gray-900"><FileText size={18} strokeWidth={2} />{t('내 원서', 'My application')}</p>
        {compact
          ? <button onClick={() => navigate('/app')} className="text-sm font-medium text-blue-600">{t('열기 →', 'Open →')}</button>
          : <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">{t('가상 Common App', 'virtual Common App')}</span>}
      </div>
      {todos.size > 0 && (
        <p data-todo-summary className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
          <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" />{t(`지금 할 일이 ${todos.size}곳에 있어요`, `To-dos in ${todos.size} section${todos.size === 1 ? '' : 's'}`)}
        </p>
      )}
      <div className="mt-2 flex flex-1 flex-col justify-between">
        {rows.map((tab) => {
          const Icon = TAB_ICONS[tab.key]
          const hint = todos.get(tab.path)
          return (
          <button
            key={tab.key}
            onClick={() => navigate(tab.path)}
            title={hint}
            className={`flex items-center gap-2 rounded-lg px-2 text-left text-sm text-gray-700 hover:bg-blue-50 ${compact ? 'py-1' : 'py-1.5'}`}
          >
            <Icon size={16} strokeWidth={2} className="shrink-0 text-gray-500" />
            <span className="flex-1">{tab.label}</span>
            {hint && <span data-todo={tab.key} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-700"><span className="h-1.5 w-1.5 rounded-full bg-red-500" />{t('할 일', 'To do')}</span>}
            <span className="tabular-nums text-xs text-gray-400">{countFor(tab.key)}</span>
            <span className="text-gray-300">›</span>
          </button>
          )
        })}
      </div>
      {!compact && (
        <button onClick={() => navigate('/app')} className="mt-2 w-full rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          {t('내 원서 열기', 'Open my application')}
        </button>
      )}
    </div>
  )
}
