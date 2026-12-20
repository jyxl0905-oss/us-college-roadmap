import { useEffect, useState } from 'react'
import { ChevronDown, Mail } from 'lucide-react'
import { t, getLang } from '../i18n'
import type { School } from '../lib/types'
import { loadSchoolPolicy, recsShort, type SchoolPolicy } from '../lib/schoolPolicy'

// 추천서 탭: 내 목표 학교가 추천서를 몇 장 받는지, 안 받는 학교는 어디인지 (공식 페이지에 적힌 것만)
export default function RecRulesBox({ schools }: { schools: School[] }) {
  const [map, setMap] = useState<Map<number, SchoolPolicy> | null>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => { void loadSchoolPolicy().then(setMap) }, [])
  if (!map) return null
  const rows = schools.map((s) => ({ s, r: map.get(s.id)?.recs ?? null })).filter((x) => x.r && recsShort(x.r))
  if (rows.length === 0) return null
  const name = (s: School) => (getLang() === 'ko' && s.name_ko ? s.name_ko : s.name)
  const none = rows.filter((x) => x.r!.counselor === 'not_accepted' && x.r!.teacher_required === 0)
  const maxTeacher = Math.max(0, ...rows.map((x) => x.r!.teacher_required ?? 0))
  return (
    <div data-rec-rules className="mt-3 rounded-xl border-2 border-gray-200 bg-white px-4 py-3">
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-2 text-left">
        <Mail size={16} strokeWidth={2} className="shrink-0 text-gray-700" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-gray-900">{t('내 목표 학교가 받는 추천서', 'What my target schools ask for')}</span>
          <span className="block text-xs text-gray-500">
            {maxTeacher > 0 && t(`선생님 추천서는 최대 ${maxTeacher}장 필요`, `Up to ${maxTeacher} teacher letter${maxTeacher === 1 ? '' : 's'} needed`)}
            {maxTeacher > 0 && none.length > 0 && ' · '}
            {none.length > 0 && t(`추천서를 안 받는 학교 ${none.length}곳`, `${none.length} take no letters`)}
          </span>
        </span>
        <ChevronDown size={16} className={`shrink-0 text-gray-400 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-2.5">
          {none.length > 0 && <p className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] leading-relaxed text-amber-900">{t(`${none.map((x) => name(x.s)).join(', ')}: 지원할 때 추천서를 받지 않아요. 보내도 읽지 않으니 이 학교 몫은 준비하지 않아도 돼요.`, `${none.map((x) => name(x.s)).join(', ')}: no letters at application — they are not read, so you need none for these.`)}</p>}
          <ul className="divide-y divide-gray-100">
            {rows.map(({ s, r }) => (
              <li key={s.id} data-rec-rule={s.id} className="py-2">
                <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]"><span className="font-semibold text-gray-900">{name(s)}</span><span className="text-gray-700">{recsShort(r)}</span></p>
                {r!.rule_ko && <p className="mt-0.5 text-[12px] leading-relaxed text-gray-600">{t(r!.rule_ko, r!.rule_en ?? r!.rule_ko)}{r!.source_url && <a href={r!.source_url} target="_blank" rel="noreferrer" className="ml-1 whitespace-nowrap text-[11px] text-blue-600 underline">{t('공식 ↗', 'Official ↗')}</a>}</p>}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] leading-relaxed text-gray-400">{t('각 대학 공식 입학처 페이지에 적힌 것만 옮겼어요. 표에 없는 학교는 아직 정리하지 못했거나 학교가 밝히지 않은 곳이에요.', 'Only what each college’s official admissions pages say. Schools not listed are not covered yet or do not state it.')}</p>
        </div>
      )}
    </div>
  )
}
