import { Megaphone, ExternalLink } from 'lucide-react'
import { t, getLang } from '../i18n'
import { navigate, slugify } from '../lib/router'
import SchoolLogo from './SchoolLogo'
import data from '../data/earlyResults.json'
import schoolsIndex from '../data/schools.index.json'

// 이번 입시의 조기 전형(ED·EA) 결과 — 각 대학이 공식 뉴스·입학처 페이지에 발표한 숫자 그대로 (src/data/earlyResults.json)
// 발표하지 않은 칸은 비워 두고, 합격률은 지원·합격 인원이 둘 다 정확한 숫자일 때만 계산. '이상'·어림수로 발표한 학교는 합격률을 계산하지 않음
interface Row {
  round: string; applied: number | null; admitted: number
  applied_q?: 'min' | 'approx'; admitted_q?: 'min' | 'approx'
  scope_ko?: string; scope_en?: string; note_ko?: string; note_en?: string
  date: string; url: string
}
const D = data as unknown as { cycle: string; entry_ko: string; entry_en: string; checked: string; schools: Record<string, Row> }
const n = (v: number) => v.toLocaleString('en-US')
const count = (v: number, q?: 'min' | 'approx') => q === 'min' ? t(`${n(v)}명 이상`, `${n(v)}+`) : q === 'approx' ? t(`약 ${n(v)}명`, `about ${n(v)}`) : t(`${n(v)}명`, n(v))
const rateOf = (r: Row) => (r.applied && !r.applied_q && !r.admitted_q ? (r.admitted / r.applied) * 100 : null)
const month = (d: string) => t(`${d.slice(0, 4)}년 ${Number(d.slice(5, 7))}월 발표`, `announced ${new Date(`${d}T00:00:00Z`).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })}`)

function Numbers({ r }: { r: Row }) {
  const rate = rateOf(r)
  return (
    <p className="mt-1 text-sm text-gray-900">
      {r.applied != null && <>{t('지원', 'Applied')} <strong className="tabular-nums">{count(r.applied, r.applied_q)}</strong> → </>}
      {t('합격', 'Admitted')} <strong className="tabular-nums">{count(r.admitted, r.admitted_q)}</strong>
      {rate !== null && <span className="ml-1.5 rounded-full bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700">{t(`합격률 ${rate.toFixed(1)}%`, `${rate.toFixed(1)}% admitted`)}</span>}
    </p>
  )
}

// 학교 상세 화면용 — 이 학교의 발표가 있을 때만 보임
export default function EarlyResultBlock({ schoolId }: { schoolId: number }) {
  const r = D.schools[String(schoolId)]
  if (!r) return null
  const scope = t(r.scope_ko ?? '', r.scope_en ?? '')
  const note = t(r.note_ko ?? '', r.note_en ?? '')
  return (
    <div data-early-result className="rounded-xl border-2 border-blue-200 bg-white px-4 py-3.5">
      <p className="flex flex-wrap items-center gap-1.5 font-semibold text-gray-900">
        <Megaphone size={18} strokeWidth={2} className="text-blue-600" />{t('이번 입시 조기 전형 결과', 'This cycle’s early-round results')}
        <span className="ml-1 text-xs font-normal text-gray-400">{t(D.entry_ko, D.entry_en)}</span>
      </p>
      <p className="mt-2 text-xs font-semibold text-gray-500">{r.round}{scope && ` (${scope})`} · {month(r.date)}</p>
      <Numbers r={r} />
      {note && <p className="mt-1.5 text-[12px] leading-relaxed text-gray-600">{note}</p>}
      <p className="mt-2 text-[11px] leading-relaxed text-gray-400">
        {t('학교가 공식 발표한 숫자 그대로예요. 나중에 나오는 공식 통계(Common Data Set)와 조금 다를 수 있어요.', 'Numbers exactly as the college announced them. Later official statistics (Common Data Set) may differ slightly.')}{' '}
        <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 underline">{t('학교 발표 보기', 'See the announcement')}<ExternalLink size={10} /></a>
      </p>
    </div>
  )
}

// 지원 방식 가이드용 — 지금까지 공식 발표된 학교 목록
export function EarlyResultsList() {
  const idx = schoolsIndex as unknown as { id: number; name: string; name_ko: string | null }[]
  const rows = Object.entries(D.schools)
    .map(([id, r]) => ({ r, s: idx.find((x) => x.id === Number(id)) }))
    .filter((x): x is { r: Row; s: { id: number; name: string; name_ko: string | null } } => !!x.s)
    .sort((a, b) => b.r.date.localeCompare(a.r.date))
  if (!rows.length) return null
  const [y, m, d] = D.checked.split('-').map(Number)
  return (
    <section data-early-results>
      <h2 className="mt-6 text-sm font-bold text-gray-900">{t('이번 입시에서 발표된 조기 전형 결과', 'Early-round results announced this cycle')} <span className="text-[11.5px] font-medium text-gray-400">· {t(D.entry_ko, D.entry_en)}</span></h2>
      <p className="mt-1 text-[12px] leading-relaxed text-gray-500">
        {t(`${y}년 ${m}월 ${d}일까지 학교가 공식 뉴스·입학처 페이지에 숫자를 발표한 ${rows.length}곳이에요. 숫자를 발표하지 않는 학교가 많고, 아직 결과가 나오지 않은 학교도 있어요.`, `The ${rows.length} colleges that had published numbers on their official news or admissions pages as of ${new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}. Many colleges do not publish early numbers, and some results are not out yet.`)}
      </p>
      <ul className="mt-2 flex flex-col gap-1.5">
        {rows.map(({ r, s }) => {
          const scope = t(r.scope_ko ?? '', r.scope_en ?? '')
          return (
            <li key={s.id} data-early-row={s.id} className="rounded-2xl border-2 border-gray-200 bg-white px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <SchoolLogo schoolId={s.id} name={s.name} size={28} />
                <button onClick={() => navigate(`/schools/${slugify(s.name)}`)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sm font-semibold text-gray-900 underline decoration-gray-300 underline-offset-2">{getLang() === 'ko' ? s.name_ko ?? s.name : s.name}</span>
                  <span className="block text-[11px] leading-snug text-gray-500">{r.round}{scope && ` (${scope})`} · {month(r.date)}</span>
                </button>
                <a href={r.url} target="_blank" rel="noopener noreferrer" aria-label={t('학교 발표 보기', 'See the announcement')} className="shrink-0 rounded-lg p-1.5 text-gray-400 active:bg-gray-100"><ExternalLink size={14} /></a>
              </div>
              <Numbers r={r} />
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-[11px] leading-relaxed text-gray-400">
        {t('학교가 발표한 숫자 그대로예요. 합격률은 지원·합격 인원이 둘 다 정확히 발표된 학교만 계산했어요. 조기 전형 합격률이 높다고 내가 붙기 쉬운 것은 아니에요.', 'Numbers exactly as announced. Admit rates are calculated only where both exact counts were published. A higher early-round rate does not mean it is easier for you to get in.')}
      </p>
    </section>
  )
}
