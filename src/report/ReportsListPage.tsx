import { useState } from 'react'
import { ChevronDown, ChevronRight, ClipboardList } from 'lucide-react'
import { PageSkeleton } from '../ui/Skeleton'
import type { ProfileRow } from '../lib/profile'
import { navigate, goBack } from '../lib/router'
import { t } from '../i18n'
import { seasonLabelKo, nextCheckinKo } from '../lib/academics'
import type { Season } from '../lib/types'
import { axisKo, axisOrder, type AxisScores } from '../lib/score'
import { useSeasonReport } from './useSeasonReport'
import GrowthChart, { sortSeasons, type SeasonPoint } from './GrowthChart'
import RadarChart from './RadarChart'

// 리포트 목록 (/reports) — 시즌마다(가을·봄·여름) 하나씩 쌓이는 시즌 리포트. 이번 시즌은 열어 보고, 지난 시즌은 그때 저장된 숫자(완료율·6축 점수)를 봄
const seasonName = (label: string) => {
  const [y, s] = label.split('-')
  return t(`${y}년 ${seasonLabelKo[s as Season] ?? s}`, `${seasonLabelKo[s as Season] ?? s} ${y}`)
}
const fullScores = (s: Partial<AxisScores>): AxisScores | null => (axisOrder.every((a) => typeof s[a] === 'number') ? (s as AxisScores) : null)

export default function ReportsListPage({ userId, profile, demo = false }: { userId: string; profile: ProfileRow; demo?: boolean }) {
  const r = useSeasonReport(userId, profile, demo)
  const [open, setOpen] = useState<string | null>(null)
  if (r.loading) return <PageSkeleton />

  // 개발 전용: 주소에 ?pasttest 를 붙이면 지난 시즌 두 개를 예시로 넣어 모양 확인 (프로덕션 빌드에서 제거됨)
  const seasons: SeasonPoint[] = import.meta.env.DEV && window.location.search.includes('pasttest')
    ? [{ season_label: '2026-spring', scores: { rigor: 55, testing: 40, spike: 35, leadership: 30, validation: 20, story: 10 }, done: 5, total: 8, plans: { done: 1, total: 2 } },
       { season_label: '2026-summer', scores: { rigor: 60, testing: 55, spike: 45, leadership: 35, validation: 30, story: 20 }, done: 4, total: 6 }]
    : r.seasons
  const past = sortSeasons(seasons.filter((s) => s.season_label !== r.seasonLabel)).reverse()
  const now: SeasonPoint = { season_label: r.seasonLabel, scores: r.scores, done: r.doneCount, total: r.totalCount }
  const pct = (p: SeasonPoint) => (p.total > 0 ? Math.round((p.done / p.total) * 100) : 0)

  return (
    <div className="min-h-dvh bg-gray-50">
      <div className="mx-auto max-w-md px-5 py-6 pb-16 lg:max-w-3xl">
        <div className="flex items-center gap-3">
          <button onClick={() => goBack(demo ? '/demo' : '/')} aria-label={t('뒤로', 'Back')} className="rounded-lg p-2 text-gray-500 active:bg-gray-100">←</button>
          <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900"><ClipboardList size={20} strokeWidth={2} />{t('리포트 목록', 'Reports')}</h1>
        </div>
        <p className="mt-2 text-sm text-gray-500">{t('시즌(가을·봄·여름)마다 리포트가 하나씩 쌓여요. 이번 시즌 리포트에서 체크리스트를 채우고, 지난 시즌은 그때의 기록으로 남아요.', 'One report per season (fall, spring, summer). Work through the checklist in this season’s report; past seasons stay as a record.')}</p>

        {/* 이번 시즌 */}
        <button data-report-current onClick={() => navigate('/reports/current')} className="mt-4 block w-full rounded-2xl border-2 border-blue-600 bg-white px-4 py-4 text-left active:bg-gray-50">
          <span className="flex items-center justify-between gap-2">
            <span>
              <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-bold text-white">{t('이번 시즌', 'This season')}</span>
              <span className="mt-1.5 block text-base font-bold text-gray-900">{seasonName(r.seasonLabel)} {t('리포트', 'report')}</span>
            </span>
            <ChevronRight size={20} className="shrink-0 text-gray-400" />
          </span>
          {!r.graduated && r.totalCount > 0 && (
            <span className="mt-3 flex items-center gap-2">
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${r.nowPct}%` }} /></span>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-blue-700">{t('체크리스트', 'Checklist')} {r.doneCount}/{r.totalCount}</span>
            </span>
          )}
          <span className="mt-2 block text-xs text-gray-500">{t(`6축 밸런스(가장 약한 축: ${axisKo[r.weakest]}) · AO가 지금 보는 것 · 체크리스트 · PDF/Word 저장`, `6-axis balance (weakest: ${axisKo[r.weakest]}) · what AOs look at now · checklist · PDF/Word export`)}</span>
        </button>

        {/* 시즌별 변화 */}
        {past.length > 0 && (
          <div className="mt-6">
            <h2 className="font-semibold text-gray-900">{t('시즌별 변화', 'Change by season')}</h2>
            <div className="mt-3 rounded-2xl border-2 border-gray-200 bg-white px-3 py-3"><GrowthChart points={[...past, now]} /></div>
            <p className="mt-1.5 text-[11px] text-gray-400">{t('맨 오른쪽은 이번 시즌이에요. 아직 진행 중이라 완료율은 시즌이 끝날 때까지 올라가요.', 'The rightmost point is this season. It is still in progress, so completion keeps rising until the season ends.')}</p>
          </div>
        )}

        {/* 지난 시즌 */}
        <h2 className="mt-6 font-semibold text-gray-900">{t('지난 시즌', 'Past seasons')}</h2>
        {past.length > 0 && !demo && !r.graduated && (
          <button data-checkin-link onClick={() => navigate('/checkin')} className="mt-1 text-sm text-blue-600 underline">{t('지난 시즌 못 한 항목 정리하기 (선택)', 'Review last season’s unfinished items (optional)')}</button>
        )}
        {past.length === 0 ? (
          <p className="mt-3 rounded-2xl border-2 border-dashed border-gray-300 bg-white px-4 py-5 text-center text-sm text-gray-500">
            {t('아직 지난 시즌 리포트가 없어요. 새 시즌이 시작되면 여기에 쌓여요.', 'No past reports yet. They appear here once a new season starts.')}<span className="mt-1 block text-xs text-gray-400">{t('다음 시즌', 'Next season')}: {nextCheckinKo()}</span>
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            {past.map((p) => {
              const on = open === p.season_label
              const sc = fullScores(p.scores)
              return (
                <div key={p.season_label} data-report-past={p.season_label} className="rounded-2xl border-2 border-gray-200 bg-white">
                  <button onClick={() => setOpen(on ? null : p.season_label)} aria-expanded={on} className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left">
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-gray-900">{seasonName(p.season_label)}</span>
                      <span className="mt-0.5 block text-xs text-gray-500">
                        {p.total > 0 ? t(`체크리스트 ${p.done}/${p.total} (${pct(p)}%)`, `Checklist ${p.done}/${p.total} (${pct(p)}%)`) : t('체크리스트 기록 없음', 'No checklist record')}
                        {p.plans && p.plans.total > 0 ? t(` · 계획 ${p.plans.done}/${p.plans.total}`, ` · plans ${p.plans.done}/${p.plans.total}`) : ''}
                      </span>
                    </span>
                    <ChevronDown size={18} className={`shrink-0 text-gray-400 transition-transform ${on ? 'rotate-180' : ''}`} />
                  </button>
                  {on && (
                    <div className="border-t border-gray-100 px-4 pb-4 pt-3">
                      {sc ? (
                        <>
                          <p className="text-xs font-semibold text-gray-500">{t('그 시즌 마지막에 저장된 6축 밸런스', '6-axis balance saved at the end of that season')}</p>
                          <RadarChart scores={sc} />
                          <p className="mt-1 text-xs text-gray-500">{axisOrder.map((a) => `${axisKo[a]} ${sc[a]}`).join(' · ')}</p>
                        </>
                      ) : (
                        <p className="text-sm text-gray-500">{t('이 시즌은 6축 점수가 저장돼 있지 않아요.', 'No 6-axis scores were saved for this season.')}</p>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
