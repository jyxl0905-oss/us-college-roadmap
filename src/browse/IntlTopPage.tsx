import { useEffect, useMemo, useState } from 'react'
import { Globe2, ExternalLink, Search, X } from 'lucide-react'
import { t, getLang } from '../i18n'
import { goBack, navigate, slugify } from '../lib/router'
import SchoolLogo from './SchoolLogo'
import data from '../data/intlStats.json'
import schoolsIndex from '../data/schools.index.json'
import { intlAdmitRate, intlUgShare, type IntlStats } from '../lib/intlStats'
import { schoolMatches } from '../data/schoolAliases'

// 국제학생을 많이 뽑은 학교 — 각 대학 공식 Common Data Set 숫자를 큰 순서로 줄 세운 화면
//  지원·합격: C1 표의 International 칸 지원·합격 인원(이 칸을 적은 학교만) · 신입생: B2 Nonresidents 신입생 · 재학: B2 Nonresidents 학부 전체
// 숫자를 확인하지 못한 학교는 순위에 없고(추정하지 않음), 많이 뽑았다는 것이 합격 가능성을 뜻하지 않음
interface Idx { id: number; name: string; name_ko: string | null; usnews_rank: number | null; lac_rank: number | null; state: string | null; kind: string }
type Metric = 'app' | 'adm' | 'fy' | 'ug'
type Kind = 'all' | 'university' | 'lac'

const STATS = data as Record<string, IntlStats>
const ROWS = (schoolsIndex as unknown as Idx[]).filter((s) => STATS[String(s.id)]).map((s) => ({ s, st: STATS[String(s.id)], share: intlUgShare(s.id) }))
const TOTAL = (schoolsIndex as unknown as Idx[]).length
const PAGE = 30
const n = (v: number) => v.toLocaleString('en-US')

export default function IntlTopPage() {
  const [metric, setMetric] = useState<Metric>('adm')
  const [kind, setKind] = useState<Kind>('all')
  const [shown, setShown] = useState(PAGE)
  const [query, setQuery] = useState('') // 학교 이름 검색 — 순위 번호는 검색 전 순위 그대로

  useEffect(() => {
    document.title = t('국제학생을 많이 뽑은 미국 대학 — 지원·합격·신입생·재학 인원 순위 (공식 자료) | 미국 대입 로드맵', 'US colleges that admit the most international students — official numbers | US College Roadmap')
    return () => { document.title = t('미국 대입 로드맵 — 미국 대학 입시 무료 관리 툴', 'US College Roadmap — free US college admissions planner') }
  }, [])

  const list = useMemo(() => ROWS
    .filter(({ s, st }) => st[metric] != null && (kind === 'all' || s.kind === kind))
    .sort((a, b) => (b.st[metric] as number) - (a.st[metric] as number)), [metric, kind])
  const max = list.length ? (list[0].st[metric] as number) : 1
  const q = query.trim()
  // 검색하면 순위 번호(전체에서 몇 위인지)를 붙인 채로 걸러서 모두 보여 줌
  const ranked = list.map((r, i) => ({ ...r, pos: i + 1 }))
  const found = q ? ranked.filter(({ s }) => schoolMatches(s, q)) : ranked
  const visible = q ? found : found.slice(0, shown)
  // 검색한 학교가 이 순위에 없으면(숫자를 확인하지 못함) 그 사실을 알려 줌
  const missing = q && !found.length ? (schoolsIndex as unknown as Idx[]).filter((s) => (kind === 'all' || s.kind === kind) && schoolMatches(s, q)).slice(0, 3) : []
  const pick = (m: Metric) => { setMetric(m); setShown(PAGE) }

  const M: Record<Metric, { tab: string; title: string; unit: string; how: string }> = {
    app: {
      tab: t('지원', 'Applied'),
      title: t('국제학생이 가장 많이 지원한 학교', 'Most international applicants'),
      unit: t('명 지원', 'applied'),
      how: t('신입생으로 지원한 국제학생 수예요. 공식 자료에서 이 숫자를 확인한 학교만 순위에 있어요.', 'International students who applied as first-years. Only schools whose official data shows this number are ranked.'),
    },
    adm: {
      tab: t('합격', 'Admitted'),
      title: t('국제학생을 가장 많이 합격시킨 학교', 'Most international students admitted'),
      unit: t('명 합격', 'admitted'),
      how: t('신입생으로 지원해 합격한 국제학생 수예요. 공식 자료에서 이 숫자를 확인한 학교만 순위에 있어요.', 'International first-year applicants who were admitted. Only schools whose official data shows this number are ranked.'),
    },
    fy: {
      tab: t('신입생', 'First-years'),
      title: t('국제학생 신입생이 가장 많은 학교', 'Most international first-years enrolled'),
      unit: t('명 입학', 'enrolled'),
      how: t('합격한 뒤 실제로 입학한 국제학생 신입생 수예요.', 'International first-years who actually enrolled.'),
    },
    ug: {
      tab: t('학부 재학', 'Undergrads'),
      title: t('학부에 국제학생이 가장 많은 학교', 'Most international undergraduates'),
      unit: t('명 재학', 'enrolled'),
      how: t('1~4학년을 모두 합쳐 학부에 다니는 국제학생 수예요.', 'International students across all undergraduate years.'),
    },
  }
  const tabBtn = (m: Metric) => (
    <button key={m} data-intl-metric={m} onClick={() => pick(m)} aria-pressed={metric === m}
      className={`whitespace-nowrap rounded-xl border-2 px-1 py-2 text-[13px] font-semibold ${metric === m ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-600'}`}>{M[m].tab}</button>
  )
  const kindBtn = (k: Kind, label: string) => (
    <button key={k} data-intl-kind={k} onClick={() => { setKind(k); setShown(PAGE) }} aria-pressed={kind === k}
      className={`shrink-0 rounded-full border-2 px-3 py-1 text-[13px] font-medium ${kind === k ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-600'}`}>{label}</button>
  )

  return (
    <div className="min-h-dvh bg-gray-50">
      <div className="mx-auto max-w-md px-5 py-6 pb-16 lg:max-w-3xl">
        <div className="flex items-center gap-3">
          <button onClick={() => goBack('/schools')} aria-label={t('뒤로', 'Back')} className="rounded-lg p-2 text-gray-500 active:bg-gray-100">←</button>
          <h1 className="flex items-center gap-1.5 text-xl font-bold text-gray-900"><Globe2 size={20} strokeWidth={2} className="text-blue-600" />{t('국제학생을 많이 뽑은 학교', 'Schools with the most international students')}</h1>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">
          {t('각 대학이 공식 자료(Common Data Set)에 적은 국제학생 인원을 많은 순서로 보여 줘요.', 'International student counts each college reports in its official Common Data Set, largest first.')}
        </p>
        <p className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[12px] leading-relaxed text-amber-900">
          {t('많이 뽑는다고 들어가기 쉬운 것은 아니에요. 학교가 클수록 인원이 많고, 지원자도 많아요. 합격 가능성이 아니라 참고용 숫자예요.', 'Admitting many does not mean easier admission. Bigger schools have bigger numbers and more applicants. These are reference numbers, not chances of admission.')}
        </p>

        <div className="relative mt-3">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input data-intl-search type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('학교 이름으로 찾기 (예: NYU, 버클리)', 'Find a school (e.g. NYU, Berkeley)')}
            aria-label={t('학교 검색', 'Search schools')} className="w-full rounded-xl border-2 border-gray-200 bg-white py-2.5 pl-9 pr-9 text-base focus:border-blue-500 focus:outline-none [&::-webkit-search-cancel-button]:hidden" />
          {query && <button onClick={() => setQuery('')} aria-label={t('검색어 지우기', 'Clear search')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 active:bg-gray-100"><X size={16} /></button>}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-1.5">{(['app', 'adm', 'fy', 'ug'] as Metric[]).map(tabBtn)}</div>
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          {kindBtn('all', t('전체', 'All'))}
          {kindBtn('university', t('종합대학', 'Universities'))}
          {kindBtn('lac', t('리버럴 아츠 칼리지', 'Liberal arts colleges'))}
        </div>

        <p className="mt-4 text-sm font-semibold text-gray-900">{M[metric].title}</p>
        <p data-intl-count className="mt-0.5 text-[11px] leading-relaxed text-gray-500">
          {M[metric].how} {t(`이 사이트 학교 ${TOTAL}곳 중 숫자가 있는 ${list.length}곳.`, `${list.length} of the ${TOTAL} schools on this site have this number.`)}
        </p>

        <ol className="mt-2 flex flex-col gap-1.5">
          {visible.map(({ s, st, pos, share }) => {
            const v = st[metric] as number
            const rate = metric === 'adm' || metric === 'app' ? intlAdmitRate(st) : null
            const rateKo = rate !== null ? ` · 합격률 ${rate < 10 ? rate.toFixed(1) : Math.round(rate)}%` : ''
            const rateEn = rate !== null ? ` · ${rate < 10 ? rate.toFixed(1) : Math.round(rate)}% admitted` : ''
            const shareText = share !== null ? t(`국제학생 약 ${share < 10 ? share.toFixed(1) : Math.round(share)}%`, `~${share < 10 ? share.toFixed(1) : Math.round(share)}% intl.`) : null
            const rank = s.lac_rank ? `LAC #${s.lac_rank}` : s.usnews_rank ? `US News #${s.usnews_rank}` : null
            // 지원 순위에는 합격 인원을, 합격 순위에는 지원 인원을 한 줄로 같이 보여 줌
            const extra = metric === 'adm' && st.app != null ? t(`지원 ${n(st.app)}명${rateKo}`, `${n(st.app)} applied${rateEn}`)
              : metric === 'app' && st.adm != null ? t(`합격 ${n(st.adm)}명${rateKo}`, `${n(st.adm)} admitted${rateEn}`)
              : null
            return (
              <li key={s.id} data-intl-row={s.id} className="rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-gray-200">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 shrink-0 text-center text-xs font-bold tabular-nums text-gray-400">{pos}</span>
                  <SchoolLogo schoolId={s.id} name={s.name} size={28} />
                  <button onClick={() => navigate(`/schools/${slugify(s.name)}`)} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-semibold text-gray-900">{getLang() === 'ko' ? s.name_ko ?? s.name : s.name}</span>
                    <span className="block truncate text-[11px] text-gray-500">{[rank, s.state, shareText].filter(Boolean).join(' · ')}</span>
                  </button>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-bold tabular-nums text-gray-900">{n(v)}</span>
                    <span className="block text-[10px] text-gray-400">{M[metric].unit}</span>
                  </span>
                </div>
                <span className="ml-[34px] mt-1.5 block h-1.5 overflow-hidden rounded-full bg-gray-100"><span className="block h-full rounded-full bg-blue-500" style={{ width: `${Math.max(1, (v / max) * 100)}%` }} /></span>
                <div className="ml-[34px] mt-1 flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-[11px] text-gray-600">{extra}</span>
                  <a href={st.url} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-0.5 text-[11px] text-gray-400 underline">CDS {st.y}<ExternalLink size={10} /></a>
                </div>
              </li>
            )
          })}
        </ol>
        {q && !found.length && (
          <p data-intl-empty className="mt-2 rounded-xl bg-white px-3.5 py-3 text-sm leading-relaxed text-gray-600 ring-1 ring-gray-200">
            {missing.length
              ? t(`${missing.map((s) => s.name_ko ?? s.name).join(', ')}: 공식 자료에서 이 숫자를 확인하지 못해 이 순위에 없어요. 위의 다른 버튼을 눌러 보세요.`, `${missing.map((s) => s.name).join(', ')}: we could not confirm this number in official data, so it is not in this ranking. Try another tab above.`)
              : t('찾는 학교가 없어요. 이름을 다시 확인해 주세요.', 'No school found. Check the name and try again.')}
          </p>
        )}
        {!q && list.length > shown && (
          <button data-intl-more onClick={() => setShown(shown + PAGE)} className="mt-3 w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 active:bg-gray-50">
            {t(`더 보기 (${list.length - shown}곳 남음)`, `Show more (${list.length - shown} left)`)}
          </button>
        )}

        <p className="mt-4 text-[11px] leading-relaxed text-gray-400">
          {t('출처: 각 대학 공식 Common Data Set(지원·합격 인원은 C1 표의 International 칸, 신입생·학부 재학은 B2 표의 Nonresidents 줄). “국제학생 약 N%”는 학부 국제학생 수를 풀타임 학부생 수(H2 표)로 나눈 값이에요. 풀타임 학생만으로 나눠서 실제보다 조금 높게 나올 수 있어요. 학교마다 자료 연도가 다를 수 있어 줄마다 연도를 적었어요. 공식 자료에서 숫자를 확인하지 못한 학교는 순위에 없어요.', 'Source: each college’s official Common Data Set (applied and admitted = International column of table C1; first-years and undergraduates = Nonresidents row of table B2). “~N% intl.” is international undergraduates divided by full-time undergraduates (table H2); because only full-time students are in the denominator it can run slightly high. Years can differ by school, so each row shows its year. Schools whose number we could not confirm in official data are not ranked.')}
        </p>
      </div>
    </div>
  )
}
