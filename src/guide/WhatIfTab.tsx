import { useState } from 'react'
import { ChevronDown, ExternalLink, HelpCircle } from 'lucide-react'
import { t } from '../i18n'
import { SCENARIOS, SCENARIO_GROUPS, type Verdict } from './applyTipsContent'

// "이럴 땐 어떻게 되나" — 떨어지면 다시 지원할 수 있는지, 보류·대기·ED 약속 등 상황별 공식 규칙
const verdictChip: Record<Verdict, { cls: string; ko: string; en: string }> = {
  no: { cls: 'bg-red-100 text-red-800', ko: '안 돼요', en: 'No' },
  yes: { cls: 'bg-green-100 text-green-800', ko: '돼요', en: 'Yes' },
  varies: { cls: 'bg-amber-100 text-amber-900', ko: '학교마다 달라요', en: 'It depends' },
}

export default function WhatIfTab() {
  const [open, setOpen] = useState<string | null>(() => new URLSearchParams(window.location.search).get('q') ?? 'ed-denied')
  return (
    <>
      <h2 className="mt-4 flex items-center gap-1.5 text-sm font-bold text-gray-900"><HelpCircle size={16} strokeWidth={2} />{t('이럴 땐 어떻게 되나요?', 'What happens if…?')}</h2>
      <p className="mt-1 text-[12.5px] leading-relaxed text-gray-600">
        {t('떨어지면 다시 지원할 수 있는지, 보류되면 뭘 해야 하는지 같은 질문을 공식 자료로 정리했어요. 학교 이름이 붙은 내용은 그 학교 공식 페이지 기준이고 다른 학교는 다를 수 있으니, 내 학교는 꼭 직접 확인하세요.', 'Answers to questions like “can I reapply if denied?” from official sources. Statements naming a school come from that school’s page — others may differ, so always check your own schools.')}
      </p>
      {SCENARIO_GROUPS.map((g) => (
        <div key={g.key}>
          <h3 className="mt-4 text-[12px] font-bold text-gray-500">{t(g.title[0], g.title[1])}</h3>
          <div className="mt-1.5 flex flex-col gap-1.5">
            {SCENARIOS.filter((s) => s.group === g.key).map((s) => {
              const on = open === s.id
              const v = verdictChip[s.verdict]
              return (
                <div key={s.id} className={`rounded-2xl border-2 bg-white ${on ? 'border-gray-900' : 'border-gray-200'}`}>
                  <button onClick={() => setOpen(on ? null : s.id)} aria-expanded={on} className="flex w-full items-start gap-2 px-3.5 py-3 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-bold leading-snug text-gray-900">{t(s.q[0], s.q[1])}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${v.cls}`}>{t(v.ko, v.en)}</span>
                        <span className="text-[12.5px] leading-snug text-gray-700">{t(s.short[0], s.short[1])}</span>
                      </span>
                    </span>
                    <ChevronDown size={17} className={`mt-0.5 shrink-0 text-gray-400 transition-transform ${on ? 'rotate-180' : ''}`} />
                  </button>
                  {on && (
                    <div className="border-t border-gray-100 px-3.5 pb-3 pt-2.5">
                      <ul className="flex flex-col gap-1.5">
                        {s.points.map((p, i) => <li key={i} className="flex gap-2 text-[12.5px] leading-relaxed text-gray-700"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-gray-400" />{t(p[0], p[1])}</li>)}
                      </ul>
                      <p className="mt-2.5 flex flex-wrap gap-x-2.5 gap-y-1 text-[11.5px]">
                        <span className="text-gray-400">{t('출처', 'Sources')}</span>
                        {s.sources.map((x) => <a key={x.url + x.label} href={x.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-blue-600 underline">{x.label}<ExternalLink size={10} /></a>)}
                      </p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </>
  )
}
