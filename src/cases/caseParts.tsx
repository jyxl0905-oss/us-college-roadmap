import { ExternalLink } from 'lucide-react'
import { t } from '../i18n'
import { majorLabel } from '../data/majors'
import schoolsIndex from '../data/schools.index.json'
import { USNEWS_EDITION } from '../browse/rankGroups'
import SchoolLogo from '../browse/SchoolLogo'
import type { AdmitCase, CaseData, CaseResult, KE, SourcedRank } from './admitCases'

// 합격 사례 목록 카드와 프로필 화면이 같이 쓰는 조각들
export const idx = new Map((schoolsIndex as unknown as { id: number; name: string; name_ko: string | null; usnews_rank: number | null; lac_rank?: number | null }[]).map((s) => [s.id, s]))
// 합격 사례 화면에서는 학교 이름을 항상 영어 공식 이름으로 보여 줌 (사용자 요청)
export const schoolName = (id: number) => idx.get(id)?.name ?? ''
// US News 순위 한 줄 (종합대 또는 리버럴 아츠). 없으면 null
export const usnewsLine = (id: number) => { const s = idx.get(id); const rank = s?.lac_rank ?? s?.usnews_rank; return rank == null ? null : { rank, lac: s?.lac_rank != null } }
export const L = (p: KE | undefined) => (p ? t(p[0], p[1]) : '')
export const ORDER: CaseResult[] = ['accepted', 'waitlisted', 'deferred', 'rejected']
export const resultLabel = (r: CaseResult) => ({ accepted: t('합격', 'Accepted'), waitlisted: t('대기', 'Waitlisted'), deferred: t('보류', 'Deferred'), rejected: t('불합격', 'Denied') })[r]
export const resultTone: Record<CaseResult, string> = { accepted: 'bg-green-50 text-green-800', waitlisted: 'bg-amber-50 text-amber-800', deferred: 'bg-amber-50 text-amber-800', rejected: 'bg-gray-100 text-gray-600' }

// 전공 이름: 사례에 직접 적은 이름이 먼저, 없으면 사이트 전공 목록
export const caseMajor = (d: Partial<CaseData>) => (d.major_name ? L(d.major_name) : d.major ? majorLabel(d.major) : '')
export const aboutLine = (d: CaseData) => [
  t(`${d.entry_year}년 입학`, `Entering ${d.entry_year}`),
  d.status && (d.status === 'intl' ? (d.korean ? t('한국 국제학생', 'International student from Korea') : t('국제학생', 'International')) : t('미국 시민권·영주권', 'U.S. citizen/PR')),
  L(d.hs_type),
].filter(Boolean).join(' · ')

// 학교 한 곳 = 로고 + 그 밑에 학교 이름 (+ 결과 표시). 합격 사례를 보여 주는 모든 곳에서 같은 모양으로 씀
export function SchoolTile({ id, badge, tone, note, size = 48, onClick, label, showRank }: { id: number; badge?: string; tone?: string; note?: string; size?: number; onClick: () => void; label?: string; showRank?: boolean }) {
  const name = schoolName(id)
  const u = showRank ? usnewsLine(id) : null
  return (
    <button data-case-school={id} onClick={onClick} aria-label={label} title={label} className="flex w-full flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-center hover:bg-gray-50 active:bg-gray-50">
      <SchoolLogo schoolId={id} name={name} size={size} />
      <span className="line-clamp-3 text-[12px] font-semibold leading-tight text-gray-900">{name}</span>
      {u && <span data-tile-rank className="text-[13px] font-bold leading-tight text-gray-900">{t(`${u.rank}위`, `#${u.rank}`)} <span className="text-[11px] font-medium text-gray-500">{u.lac ? t('US News 리버럴 아츠', 'US News liberal arts') : 'US News'}</span></span>}
      {badge && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone ?? ''}`}>{badge}</span>}
      {note && <span className="text-[11px] font-semibold text-blue-700">{note}</span>}
    </button>
  )
}

// 발표 기관·연도판·출처 링크가 붙은 순위 한 칸
function SourcedRankItem({ label, m }: { label: string; m: SourcedRank }) {
  return (
    <div className="rounded-lg bg-gray-50 px-3 py-2">
      <dt className="text-[11px] text-gray-500">{label}</dt>
      <dd className="text-lg font-bold leading-snug text-gray-900">{t(`${m.rank}위`, `#${m.rank}`)} <span className="text-[11px] font-normal text-gray-500">{m.publisher} {m.edition}</span></dd>
      {(m.of || m.note) && <dd className="text-[11px] leading-relaxed text-gray-500">{[m.of ? t(`${m.of}곳 중`, `of ${m.of} schools`) : '', m.note ? t(...m.note) : ''].filter(Boolean).join(' · ')}</dd>}
      <dd className="mt-1"><a data-rank-source href={m.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 py-1 text-xs font-semibold text-blue-600 underline">{t('출처 바로가기', 'View source')}<ExternalLink size={12} strokeWidth={2.2} /></a></dd>
    </div>
  )
}

// 학교 순위(US News, 없으면 출처가 있는 다른 순위) + 전공 순위(출처가 있을 때만)
export const hasRanks = (r: AdmitCase['data']['results'][number]) => { const s = idx.get(r.school_id); return (s?.lac_rank ?? s?.usnews_rank) != null || !!r.school_rank || !!r.major_rank }
export function Ranks({ r }: { r: AdmitCase['data']['results'][number] }) {
  const s = idx.get(r.school_id)
  const lac = s?.lac_rank != null
  const rank = s?.lac_rank ?? s?.usnews_rank
  const m = r.major_rank
  const alt = rank == null ? r.school_rank : undefined
  if (rank == null && !alt && !m) return null
  return (
    <dl data-case-ranks className={`mt-3 grid gap-2 ${(rank != null || alt) && m ? 'grid-cols-2' : ''}`}>
      {rank != null && (
        <div className="rounded-lg bg-gray-50 px-3 py-2">
          <dt className="text-[11px] text-gray-500">{lac ? t('학교 순위 (리버럴 아츠)', 'School rank (liberal arts)') : t('학교 순위 (미국 종합대)', 'School rank (national)')}</dt>
          <dd className="text-lg font-bold leading-snug text-gray-900">{t(`${rank}위`, `#${rank}`)} <span className="text-[11px] font-normal text-gray-500">US News {USNEWS_EDITION}</span></dd>
        </div>
      )}
      {alt && <SourcedRankItem label={L(alt.label)} m={alt} />}
      {m && <SourcedRankItem label={t('전공 순위 (전미)', 'Major rank (U.S.)')} m={m} />}
    </dl>
  )
}
