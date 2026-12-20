import { useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import { loadUcGuide, type UcItem } from '../lib/schoolPolicy'
import VerifiedBadge from '../ui/VerifiedBadge'

// 지원 방식 가이드 → UC 원서: UC(캘리포니아대)와 CSU는 Common App을 쓰지 않아서, 뭐가 다른지 항목별로 나란히 (UC·CSU 공식 페이지 기준)
export default function UcAppTab({ loggedIn }: { loggedIn: boolean }) {
  const [d, setD] = useState<{ uc: UcItem[]; csu: UcItem[]; verified_at: string } | null>(null)
  const [sys, setSys] = useState<'uc' | 'csu'>('uc')
  useEffect(() => { void loadUcGuide().then(setD) }, [])
  if (!d) return null
  const items = sys === 'uc' ? d.uc : d.csu
  const compare = items.some((it) => it.ca_ko)
  return (
    <div data-uc-tab>
      <h2 className="mt-4 text-sm font-bold text-gray-900">{t('UC·CSU는 Common App이 아니에요', 'UC and CSU are not on the Common App')}</h2>
      <p className="mt-1 text-[12.5px] leading-relaxed text-gray-600">
        {t('UC(버클리·UCLA 등 캘리포니아대 9곳)와 CSU(캘리포니아 주립대)는 자체 원서를 따로 써요. 에세이, 활동, 추천서, GPA 계산이 Common App 학교들과 달라서 따로 준비해야 해요.', 'UC (Berkeley, UCLA and the other UC campuses) and CSU use their own applications. Essays, activities, letters and GPA all work differently from Common App schools, so they need separate preparation.')}
      </p>
      <VerifiedBadge className="mt-2" date={d.verified_at} sources={t('UC 입학처 · CSU 캠퍼스 공식 페이지', 'UC Admissions · CSU campus pages')} />
      <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-gray-200/70 p-1" role="tablist">
        {(['uc', 'csu'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={sys === k} data-uc-sys={k} onClick={() => setSys(k)} className={`rounded-lg px-2 py-1.5 text-[12.5px] font-semibold ${sys === k ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}>{k === 'uc' ? t('UC 원서', 'UC Application') : 'Cal State Apply (CSU)'}</button>
        ))}
      </div>

      <div className="mt-3 overflow-hidden rounded-2xl border-2 border-gray-200 bg-white">
        {compare && (
          <div className="hidden border-b-2 border-gray-200 bg-gray-50 px-4 py-2 text-[11.5px] font-semibold text-gray-500 md:grid md:grid-cols-[120px_1fr_1.7fr] md:gap-4">
            <span />
            <span>{t('Common App 학교 (보통)', 'Common App schools (typical)')}</span>
            <span className="text-blue-800">UC</span>
          </div>
        )}
        <div className="divide-y divide-gray-100">
          {items.map((it, i) => (
            <div key={i} data-uc-item className={`px-4 py-3 ${compare ? 'md:grid md:grid-cols-[120px_1fr_1.7fr] md:gap-4' : 'md:grid md:grid-cols-[120px_1fr] md:gap-4'}`}>
              <p className="text-[13px] font-bold text-gray-900">{t(it.topic_ko, it.topic_en)}</p>
              {compare && (
                <p className="mt-1 text-[12.5px] leading-relaxed text-gray-500 md:mt-0">
                  <span className="mr-1 rounded bg-gray-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-gray-500 md:hidden">Common App</span>
                  {t(it.ca_ko, it.ca_en)}
                </p>
              )}
              <p className="mt-1 text-[13px] leading-relaxed text-gray-800 md:mt-0">
                {compare && <span className="mr-1 rounded bg-blue-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-blue-800 md:hidden">UC</span>}
                {t(it.uc_ko, it.uc_en)}
                <a href={it.source_url} target="_blank" rel="noreferrer" className="ml-1 inline-flex items-center gap-0.5 whitespace-nowrap text-[11px] font-semibold text-blue-600 underline">{t('공식', 'Official')}<ExternalLink size={10} /></a>
              </p>
            </div>
          ))}
        </div>
      </div>

      {loggedIn && <button onClick={() => navigate('/app/colleges')} className="mt-3 text-[12px] font-semibold text-blue-600 underline">{t('내 목표 학교의 규칙은 지원 표 아래 “학교마다 다른 점”에서 →', 'See your target schools’ rules under the application table →')}</button>}
      <p className="mt-3 text-[11px] leading-relaxed text-gray-400">
        {compare && t('Common App 쪽은 흔한 경우를 적은 것이고, 학교마다 달라요. ', 'The Common App column shows the typical case; schools differ. ')}
        {sys === 'csu' && t('CSU 본부 사이트가 열리지 않아, 캠퍼스 공식 페이지와 UC가 낸 UC–CSU 비교 자료로 정리했어요. ', 'The CSU system site could not be opened, so this uses campus pages and UC’s official UC–CSU comparison sheet. ')}
        {t('규정은 해마다 바뀔 수 있어요. 지원 전에 각 항목의 공식 출처에서 꼭 다시 확인하세요.', 'Rules can change each year. Re-check each item at its official source before applying.')}
      </p>
    </div>
  )
}
