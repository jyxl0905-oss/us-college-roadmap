import { useEffect, useState } from 'react'
import { CalendarClock } from 'lucide-react'
import { t } from '../i18n'
import { timingLabel } from '../lib/academics'

// 시민권·영주권자 신입생 기준 재정지원 서류·마감 시기 — 각 대학 재정지원처 공식 페이지 (src/data/aidDeadlines.json)
// 구체 날짜 대신 시기('11월 초')만 보여 주고, 정확한 날짜는 공식 페이지로 연결
export interface AidDeadline { id: number; forms: string[]; ed: string | null; ea: string | null; rd: string | null; kind: 'required' | 'priority' | 'mixed' | null; cycle: string | null; source_url: string }
let cache: Promise<Map<number, AidDeadline>> | null = null
export const loadAidDeadlines = () =>
  (cache ??= import('../data/aidDeadlines.json').then((m) => new Map((m.default as unknown as { schools: AidDeadline[] }).schools.map((r) => [r.id, r]))))

export function useAidDeadline(schoolId: number, on = true): AidDeadline | null {
  const [d, setD] = useState<AidDeadline | null>(null)
  useEffect(() => {
    let alive = true
    setD(null)
    if (on) void loadAidDeadlines().then((m) => { if (alive) setD(m.get(schoolId) ?? null) })
    return () => { alive = false }
  }, [schoolId, on])
  return d
}

const formLabel = (f: string) =>
  f === 'school form' ? t('학교 자체 서류', 'School’s own form') : f === 'state form' ? t('주 정부 서류', 'State form') : f === 'IDOC' ? t('IDOC(세금 서류 제출)', 'IDOC (tax documents)') : f
// 전형별 시기 — 모두 같으면 한 줄로
export function aidRounds(d: AidDeadline): [string, string][] {
  const rows = ([['ED', d.ed], ['EA', d.ea], ['RD', d.rd]] as [string, string | null][]).filter((r): r is [string, string] => !!r[1])
  if (rows.length > 1 && rows.every((r) => r[1] === rows[0][1])) return [[t('모든 전형', 'All plans'), rows[0][1]]]
  return rows
}

// 목표 학교 카드용 한 줄
export function DomAidLine({ schoolId }: { schoolId: number }) {
  const d = useAidDeadline(schoolId)
  if (!d) return null
  const rounds = aidRounds(d)
  return (
    <p data-aid-line className="text-xs text-gray-600">
      <CalendarClock size={13} strokeWidth={2} className="mr-1 inline -mt-0.5" />
      {d.forms.filter((f) => f === 'FAFSA' || f === 'CSS Profile').join(' + ')}
      {rounds.length > 0 && <> · {rounds.map(([k, v]) => `${k} ${timingLabel(v)}`).join(' · ')}</>}
      <a href={d.source_url} target="_blank" rel="noreferrer" className="ml-1 text-blue-600 underline">{t('공식 ↗', 'Official ↗')}</a>
    </p>
  )
}

// 학교 상세용 칸
export default function DomAidDeadline({ schoolId }: { schoolId: number }) {
  const d = useAidDeadline(schoolId)
  if (!d) return null
  const rounds = aidRounds(d)
  return (
    <div data-aid-deadline className="mt-3 rounded-lg bg-blue-50/60 px-3 py-2.5 ring-1 ring-blue-100">
      <p className="flex items-center gap-1 text-[13px] font-semibold text-gray-900"><CalendarClock size={15} className="text-blue-600" />{t('재정지원 서류와 마감 시기', 'Aid forms and when they are due')}</p>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {d.forms.map((f) => <span key={f} className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-gray-700 ring-1 ring-gray-200">{formLabel(f)}</span>)}
      </div>
      {rounds.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">
          {rounds.map(([k, v]) => <span key={k} className="text-gray-700">{k} <span className="font-bold text-gray-900">{timingLabel(v)}</span></span>)}
        </div>
      ) : (
        <p className="mt-2 text-[12px] text-gray-600">{t('학교가 마감 날짜를 따로 적지 않았어요 — FAFSA가 열리면 되도록 빨리 내라고 안내해요.', 'The school lists no date — it says to file the FAFSA as early as possible.')}</p>
      )}
      <p className="mt-1.5 text-[11px] leading-relaxed text-gray-500">
        {d.kind === 'required' ? t('이 시기까지 내야 해요.', 'Due by this time.') : d.kind === 'priority' ? t('우선 마감이에요 — 이 시기까지 내야 지원을 가장 많이 받을 수 있어요.', 'Priority date — file by then for the most aid.') : d.kind === 'mixed' ? t('우선 마감과 최종 마감이 따로 있어요.', 'Priority and final dates differ.') : ''}
        {d.cycle && d.cycle !== '2027-28' && t(` 학교가 아직 ${d.cycle}학년도 날짜만 공개했어요.`, ` The school still shows ${d.cycle} dates.`)}
        {t(' 정확한 날짜와 ED2 같은 다른 전형은 ', ' For exact dates and other plans such as ED II, see the ')}
        <a href={d.source_url} target="_blank" rel="noreferrer" className="font-medium text-blue-600 underline">{t('학교 재정지원처 공식 페이지 ↗', 'school’s official aid page ↗')}</a>
        {t('에서 확인하세요.', '.')}
      </p>
    </div>
  )
}
