import { useEffect, useState } from 'react'
import { Landmark, MapPin, ExternalLink } from 'lucide-react'
import { t } from '../i18n'
import { US_STATES } from '../data/usStates'

// 시민권·영주권자용 재정지원 — 전국 공통(FAFSA·Pell·CSS Profile·National Merit·Net Price Calculator)과
// 주 정부 지원 프로그램(주마다 담당 기관·대표 프로그램·공식 링크). 금액·마감은 해마다 바뀌어서 싣지 않고 공식 페이지로 연결.
interface National { topic: string; title_ko: string; title_en: string; ko: string; en: string; source_url: string }
interface Program { name: string; kind: 'need' | 'merit' | 'both' | 'other'; url: string; ko: string; en: string }
interface StateAid { state: string; agency: string; agency_url: string; apply_ko: string | null; apply_en: string | null; programs: Program[]; indirect?: 'reader' | 'archive' }
interface DomAid { verified_at: string; national: National[]; states: StateAid[]; not_listed: string[] }

let cache: Promise<DomAid> | null = null
const load = () => (cache ??= import('../data/domAid.json').then((m) => m.default as unknown as DomAid))

const KIND: Record<Program['kind'], [string, string, string]> = {
  need: ['가정 형편 기준', 'Need-based', 'bg-blue-100 text-blue-800'],
  merit: ['성적 기준', 'Merit-based', 'bg-amber-100 text-amber-800'],
  both: ['형편 + 성적', 'Need + merit', 'bg-purple-100 text-purple-800'],
  other: ['기타', 'Other', 'bg-gray-100 text-gray-700'],
}

export default function DomAidSection({ myState }: { myState: string | null }) {
  const [d, setD] = useState<DomAid | null>(null)
  const [st, setSt] = useState<string>('')
  useEffect(() => { if (d && myState && d.states.some((x) => x.state === myState && x.programs.length > 0)) setSt((v) => v || myState) }, [d, myState])
  useEffect(() => { let on = true; load().then((x) => { if (on) setD(x) }, () => {}); return () => { on = false } }, [])
  if (!d) return null
  const cur = d.states.find((s) => s.state === st) ?? null
  const stateName = (code: string) => US_STATES.find(([c]) => c === code)?.[1] ?? code
  const has = new Set(d.states.filter((s) => s.programs.length > 0).map((s) => s.state))

  return (
    <div data-dom-aid className="mt-5">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-900"><Landmark size={16} strokeWidth={2} className="text-blue-600" />{t('미국 학생이 알아 둘 지원 (전국 공통)', 'Aid every U.S. student should know (nationwide)')}</p>
      <div className="mt-2 flex flex-col gap-2">
        {d.national.map((n) => (
          <div key={n.topic} className="rounded-xl border-2 border-gray-200 bg-white px-4 py-3">
            <p className="text-sm font-semibold text-gray-900">{t(n.title_ko, n.title_en)}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-gray-600">{t(n.ko, n.en)}</p>
            <a href={n.source_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-0.5 text-[11px] text-blue-600 underline">{new URL(n.source_url).hostname.replace(/^www\./, '')}<ExternalLink size={10} /></a>
          </div>
        ))}
      </div>

      <p className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-gray-900"><MapPin size={16} strokeWidth={2} className="text-blue-600" />{t('내 주의 주 정부 지원', 'State aid where you live')}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-gray-500">{t('주 정부 지원은 보통 그 주에 사는 학생이 그 주 안의 대학에 갈 때 받아요. 금액과 마감은 해마다 바뀌니 공식 페이지에서 확인하세요.', 'State aid usually goes to residents attending college in that state. Amounts and deadlines change every year — check the official page.')}</p>
      <select data-dom-aid-state value={st} onChange={(e) => setSt(e.target.value)} aria-label={t('주 고르기', 'Choose a state')} className="mt-2 w-full rounded-lg border-2 border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none">
        <option value="">{t('주를 골라 주세요', 'Choose a state')}</option>
        {US_STATES.filter(([c]) => has.has(c)).map(([c, n]) => <option key={c} value={c}>{n} ({c}){c === myState ? t(' · 내 주', ' · my state') : ''}</option>)}
      </select>
      {myState && d.not_listed.includes(myState) && !st && <p data-dom-aid-mine-missing className="mt-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">{t(`내 주(${stateName(myState)})는 아직 싣지 못했어요 — 공식 페이지를 직접 확인하지 못했기 때문이에요. 주 정부 학자금 담당 기관 사이트에서 확인해 주세요.`, `Your state (${stateName(myState)}) is not listed yet because we could not check its official page directly. Please check your state’s student-aid agency.`)}</p>}
      {myState === 'outside' && !st && <p className="mt-1.5 text-xs leading-relaxed text-gray-500">{t('미국 밖에 살면 보통 어느 주의 거주자도 아니어서 주 정부 지원 대상이 아닌 경우가 많아요. 부모님의 주 거주 기록이 있다면 그 주의 공식 페이지에서 조건을 확인하세요.', 'If you live outside the U.S., you usually do not count as a resident of any state, so state aid often does not apply. If your family keeps residency in a state, check that state’s official rules.')}</p>}
      {cur && (
        <div data-dom-aid-card className="mt-2 rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5">
          <p className="text-sm font-bold text-gray-900">{stateName(cur.state)}</p>
          <p className="mt-0.5 text-xs text-gray-600">{t('담당 기관', 'Agency')}: <a href={cur.agency_url} target="_blank" rel="noreferrer" className="text-blue-600 underline">{cur.agency} ↗</a></p>
          {(cur.apply_ko || cur.apply_en) && <p className="mt-0.5 text-xs text-gray-600">{t('신청할 때 내는 것', 'What you file')}: <span className="font-medium text-gray-800">{t(cur.apply_ko ?? cur.apply_en ?? '', cur.apply_en ?? '')}</span></p>}
          {cur.indirect && <p data-dom-aid-indirect className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">{t('이 주의 공식 사이트는 한국에서 열리지 않아, 직접 열어 보지 못하고 다른 경로로 읽은 내용을 정리했어요. 신청하기 전에 공식 페이지에서 꼭 다시 확인하세요.', 'This state’s official site does not open from Korea, so this summary comes from an indirect reading of the page, not a direct visit. Please confirm on the official page before you apply.')}</p>}
          <div className="mt-2.5 flex flex-col gap-2">
            {cur.programs.map((p) => (
              <div key={p.name} className="rounded-lg bg-gray-50 px-3 py-2.5">
                <p className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-gray-900">{p.name}<span className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold ${KIND[p.kind][2]}`}>{t(KIND[p.kind][0], KIND[p.kind][1])}</span></p>
                <p className="mt-0.5 text-xs leading-relaxed text-gray-600">{t(p.ko, p.en)}</p>
                <a href={p.url} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] text-blue-600 underline">{t('공식 페이지', 'Official page')}<ExternalLink size={10} /></a>
              </div>
            ))}
          </div>
        </div>
      )}
      {d.not_listed.length > 0 && <p data-dom-aid-missing className="mt-2 text-xs leading-relaxed text-gray-500">{t(`아직 싣지 못한 주 ${d.not_listed.length}곳: ${d.not_listed.join(' · ')} — 공식 페이지를 직접 확인하지 못했어요. 이 주에 살면 “주 이름 + state financial aid”로 주 정부 담당 기관을 찾아보세요.`, `Not listed yet (${d.not_listed.length}): ${d.not_listed.join(' · ')} — we could not check the official pages directly. If you live there, search “your state + state financial aid” for the state agency.`)}</p>}
      <p className="mt-2 text-[11px] leading-relaxed text-gray-400">{t(`각 주 정부·담당 기관 공식 페이지 내용이에요 (${d.verified_at} 확인, 직접 열지 못한 주는 카드에 따로 표시). 주마다 대표 프로그램 몇 개만 실었어요 — 전체 목록은 담당 기관 페이지에 있어요.`, `From each state agency’s official page (${d.verified_at}; states we could not open directly are marked on their card). Only a few main programs per state are listed — see the agency page for the full list.`)}</p>
    </div>
  )
}
