import { ChevronLeft, ChevronRight } from 'lucide-react'
import SchoolLogo from '../browse/SchoolLogo'
import { t } from '../i18n'
import { bandsOf, daysIn, iso, todayIso, type Band, type CalItem, type PlanType } from './deadlineItems'

const BAND: Record<PlanType | 'none', { soft: string; solid: string }> = {
  ED: { soft: 'bg-red-100 text-red-700', solid: 'bg-red-600 text-white' },
  'ED II': { soft: 'bg-red-100 text-red-700', solid: 'bg-red-600 text-white' },
  REA: { soft: 'bg-amber-100 text-amber-900', solid: 'bg-amber-700 text-white' },
  EA: { soft: 'bg-blue-100 text-blue-800', solid: 'bg-blue-600 text-white' },
  RD: { soft: 'bg-gray-200 text-gray-800', solid: 'bg-gray-700 text-white' },
  none: { soft: 'bg-gray-200 text-gray-800', solid: 'bg-gray-700 text-white' },
}

interface Props {
  year: number
  month: number // 1~12
  items: CalItem[]
  selected: string | null
  onSelect: (key: string | null) => void
  onMove: (delta: 1 | -1) => void
  canPrev: boolean
  canNext: boolean
  title: string
}

// 날짜가 적힌 한 달 달력 — 마감 시기를 색 띠로 칠함. 띠를 누르면 아래 목록이 그 학교들로 좁혀짐
export default function MonthCalendar({ year, month, items, selected, onSelect, onMove, canPrev, canNext, title }: Props) {
  const first = new Date(year, month - 1, 1).getDay() // 0 = 일요일
  const total = daysIn(year, month)
  const weeks: (number | null)[][] = []
  for (let cell = 0; cell < first + total; cell += 7)
    weeks.push(Array.from({ length: 7 }, (_, i) => { const d = cell + i - first + 1; return d >= 1 && d <= total ? d : null }))
  const bands = bandsOf(items)
  const today = todayIso()
  const arrow = 'rounded-lg p-2 text-gray-500 active:bg-gray-100 disabled:opacity-30'

  // 이 주에 걸리는 띠를 겹치지 않게 줄에 배치
  const rowsFor = (week: (number | null)[]) => {
    const placed: { band: Band; from: number; to: number; lane: number }[] = []
    for (const band of bands) {
      const cols = week.map((d, i) => (d !== null && iso(year, month, d) >= band.start && iso(year, month, d) <= band.end ? i : -1)).filter((i) => i >= 0)
      if (cols.length === 0) continue
      const from = cols[0], to = cols[cols.length - 1]
      let lane = 0
      while (placed.some((p) => p.lane === lane && p.from <= to && p.to >= from)) lane++
      placed.push({ band, from, to, lane })
    }
    return placed
  }

  return (
    <div data-month-calendar={`${year}-${month}`} className="rounded-2xl border-2 border-gray-200 bg-white px-2 pb-2 pt-1.5 sm:px-3">
      <div className="flex items-center justify-between">
        <button onClick={() => onMove(-1)} disabled={!canPrev} aria-label={t('이전 달', 'Previous month')} className={arrow}><ChevronLeft size={20} strokeWidth={2} /></button>
        <p className="font-bold text-gray-900" aria-live="polite">{title}</p>
        <button onClick={() => onMove(1)} disabled={!canNext} aria-label={t('다음 달', 'Next month')} className={arrow}><ChevronRight size={20} strokeWidth={2} /></button>
      </div>
      <div className="mt-1 grid grid-cols-7 text-center text-[11px] font-medium text-gray-400">
        {[t('일', 'Sun'), t('월', 'Mon'), t('화', 'Tue'), t('수', 'Wed'), t('목', 'Thu'), t('금', 'Fri'), t('토', 'Sat')].map((d, i) => <span key={d} className={i === 0 ? 'text-red-400' : ''}>{d}</span>)}
      </div>
      {weeks.map((week, w) => (
        <div key={w} className="mt-1 min-h-12 border-t border-gray-100 pt-1">
          <div className="grid grid-cols-7 text-center text-xs tabular-nums">
            {week.map((d, i) => (
              <span key={i} className="flex h-6 items-center justify-center">
                {d !== null && <span className={`flex h-6 w-6 items-center justify-center rounded-full ${iso(year, month, d) === today ? 'bg-blue-600 font-bold text-white' : i === 0 ? 'text-red-500' : 'text-gray-700'}`} aria-current={iso(year, month, d) === today ? 'date' : undefined}>{d}</span>}
              </span>
            ))}
          </div>
          <div className="mt-0.5 grid grid-cols-7 gap-y-0.5">
            {rowsFor(week).map(({ band, from, to, lane }) => {
              const tone = BAND[band.plan ?? 'none'][band.exact ? 'solid' : 'soft']
              const n = band.items.length
              const span = to - from + 1
              const opens = iso(year, month, week[from]!) === band.start
              const closes = iso(year, month, week[to]!) === band.end
              const plan = band.priority ? t('우선', 'Priority') : band.plan ?? t('마감', 'Due')
              const names = band.items.map((x) => x.school.name).join(', ')
              return (
                <button
                  key={band.key}
                  data-band={band.key}
                  onClick={() => onSelect(selected === band.key ? null : band.key)}
                  aria-pressed={selected === band.key}
                  aria-label={t(`${plan} ${n}곳: ${names}`, `${plan}, ${n} school${n === 1 ? '' : 's'}: ${names}`)}
                  style={{ gridColumn: `${from + 1} / ${to + 2}`, gridRow: lane + 1 }}
                  className={`flex h-6 min-w-0 items-center gap-1 overflow-hidden px-1 text-[11px] font-semibold ${tone} ${opens ? 'ml-0.5 rounded-l-md' : ''} ${closes ? 'mr-0.5 rounded-r-md' : ''} ${selected !== null && selected !== band.key ? 'opacity-40' : ''}`}
                >
                  <span className="shrink-0 whitespace-nowrap">{plan}{span > 1 && n > 1 ? t(` ${n}곳`, ` ×${n}`) : ''}</span>
                  {(span >= 2 || (band.exact && n === 1)) && (
                    <span className="flex min-w-0 items-center gap-0.5 overflow-hidden">
                      {band.items.slice(0, Math.max(1, span * 2 - 3)).map((x) => <SchoolLogo key={x.id} schoolId={x.school.id} name={x.school.name} size={16} />)}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
