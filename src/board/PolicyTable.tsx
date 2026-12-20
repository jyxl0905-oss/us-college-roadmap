import { useEffect, useState } from 'react'
import { Scale } from 'lucide-react'
import { t, getLang } from '../i18n'
import type { School } from '../lib/types'
import type { Course } from '../app/appData'
import SchoolLogo from '../browse/SchoolLogo'
import PolicyDigest from './PolicyDigest'
import { loadSchoolPolicy, gpaShort, recsShort, gradesShort, platformText, needsOtherApp, policyGpa, type SchoolPolicy } from '../lib/schoolPolicy'

// 지원 학교 화면의 '학교마다 다른 점' 보기: 내 목표 학교가 GPA·성적·추천서·원서를 어떻게 다루는지 한 표로 (공식 페이지에 적힌 것만, 없으면 "안내 없음")
// 위쪽 전환 버튼으로 바로 여는 화면이라 접지 않고 항상 펼쳐 둠
export default function PolicyTable({ schools, courses, onOpen }: { schools: School[]; courses: Course[] | null; onOpen: (id: number) => void }) {
  const [map, setMap] = useState<Map<number, SchoolPolicy> | null>(null)
  useEffect(() => { void loadSchoolPolicy().then(setMap) }, [])
  if (!map) return <div className="skeleton mt-4 h-40 rounded-xl" />
  const rows = schools.map((s) => ({ s, p: map.get(s.id) })).filter((x) => x.p) as { s: School; p: SchoolPolicy }[]
  if (rows.length === 0)
    return (
      <p data-board-policy className="mt-4 rounded-xl border-2 border-dashed border-gray-200 px-4 py-8 text-center text-sm leading-relaxed text-gray-500">
        {schools.length === 0
          ? t('목표 학교를 정하면 그 학교들 기준으로 학교마다 다른 점을 보여 줘요.', 'Pick target schools and this view shows how each of them differs.')
          : t('내 목표 학교는 아직 공식 페이지를 정리하지 못했어요.', 'We have not covered your target schools yet.')}
      </p>
    )
  const missing = schools.length - rows.length
  const name = (s: School) => (getLang() === 'ko' && s.name_ko ? s.name_ko : s.name)
  const none = <span className="text-gray-400">{t('안내 없음', 'Not stated')}</span>
  const th = 'px-2 py-2 text-left text-[11.5px] font-semibold text-gray-500'
  const td = 'px-2 py-2.5 align-top text-[12.5px] text-gray-800'
  return (
    <div data-board-policy className="mt-4 rounded-xl border-2 border-gray-200 bg-white">
      <div className="flex items-center gap-2 px-4 py-3">
        <Scale size={16} strokeWidth={2} className="shrink-0 text-gray-700" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-gray-900">{t('학교마다 다른 점', 'How each school differs')}<span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">{t('중요', 'Important')}</span></span>
          <span className="block text-xs text-gray-500">{t(`내 목표 학교 ${schools.length}곳 기준 · GPA를 다시 계산하는지, 성적은 어떻게 내는지, 추천서는 몇 장인지, 어떤 원서를 쓰는지`, `Based on your ${schools.length} target school${schools.length === 1 ? '' : 's'} · GPA recalculation, grade reporting, letters and which application`)}</span>
        </span>
      </div>
        <div className="border-t border-gray-100 px-4 pb-3.5 pt-3">
          <PolicyDigest rows={rows} courses={courses} className="mb-2 rounded-lg bg-gray-50 px-3" />
          {/* 폰: 학교마다 카드 한 장 (옆으로 밀지 않아도 다 보이게) */}
          <ul className="divide-y divide-gray-100 md:hidden">
            {rows.map(({ s, p }) => {
              const g = gpaShort(p.gpa)
              const mine = courses ? policyGpa(courses, p.gpa) : null
              const recs = recsShort(p.recs)
              const noLetters = p.recs?.counselor === 'not_accepted' && p.recs.teacher_required === 0
              const line = (label: string, value: React.ReactNode) => (<><dt className="text-gray-500">{label}</dt><dd className="min-w-0 text-gray-800">{value}</dd></>)
              return (
                <li key={s.id} data-policy-card={s.id} className="py-3">
                  <button onClick={() => onOpen(s.id)} className="flex w-full items-center gap-1.5 text-left text-[13.5px] font-semibold text-gray-900">
                    <SchoolLogo schoolId={s.id} name={s.name} size={20} /><span className="min-w-0 flex-1 truncate">{name(s)}</span><span className="shrink-0 text-[11px] font-normal text-blue-600">{t('자세히', 'Details')}</span>
                  </button>
                  <dl className="mt-1.5 grid grid-cols-[4.5rem_1fr] gap-x-2 gap-y-1 text-[12.5px] leading-snug">
                    {line(t('GPA', 'GPA'), <>{g.tone === 'none' ? none : <span className={g.tone === 'yes' ? 'font-semibold text-blue-800' : ''}>{g.label}</span>}{mine && <span className="ml-1.5 whitespace-nowrap rounded bg-blue-50 px-1.5 py-0.5 font-semibold tabular-nums text-blue-900">{t('내 GPA ', 'Mine ')}{(mine.weighted != null && p.gpa?.weighting === 'weighted' ? mine.weighted : mine.unweighted).toFixed(2)}</span>}</>)}
                    {line(t('성적', 'Grades'), gradesShort(p.grades) ?? none)}
                    {line(t('추천서', 'Letters'), recs ? <span className={noLetters ? 'font-semibold text-amber-800' : ''}>{recs}</span> : none)}
                    {line(t('원서', 'Apply via'), platformText(p.platforms) ? <span className={needsOtherApp(p) ? 'font-semibold text-amber-800' : ''}>{platformText(p.platforms)}</span> : none)}
                  </dl>
                </li>
              )
            })}
          </ul>
          <div className="-mx-4 hidden overflow-x-auto px-4 md:block">
            <table className="w-full min-w-[780px] border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className={`${th} sticky left-0 z-10 bg-white`}>{t('학교', 'School')}</th>
                  <th className={th}>{t('GPA 보는 법', 'How GPA is read')}</th>
                  <th className={th}>{t('이 방식의 내 GPA', 'My GPA that way')}</th>
                  <th className={th}>{t('성적 내는 법', 'Grades sent')}</th>
                  <th className={th}>{t('추천서', 'Letters')}</th>
                  <th className={th}>{t('원서', 'Application')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ s, p }) => {
                  const g = gpaShort(p.gpa)
                  const mine = courses ? policyGpa(courses, p.gpa) : null
                  const recs = recsShort(p.recs)
                  const noLetters = p.recs?.counselor === 'not_accepted' && p.recs.teacher_required === 0
                  return (
                    <tr key={s.id} data-policy-row={s.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/60">
                      <td className={`${td} sticky left-0 z-10 bg-white`}>
                        <button onClick={() => onOpen(s.id)} className="flex max-w-[150px] items-center gap-1.5 text-left font-semibold text-gray-900 hover:underline md:max-w-[190px]">
                          <SchoolLogo schoolId={s.id} name={s.name} size={20} /><span className="min-w-0 truncate">{name(s)}</span>
                        </button>
                      </td>
                      <td className={td} title={t(p.gpa?.summary_ko ?? '', p.gpa?.summary_en ?? '')}>{g.tone === 'none' ? none : <span className={g.tone === 'yes' ? 'font-semibold text-blue-800' : ''}>{g.label}</span>}</td>
                      <td className={`${td} tabular-nums`}>
                        {mine ? <span data-policy-my-gpa className="font-semibold text-gray-900">{(mine.weighted != null && p.gpa?.weighting === 'weighted' ? mine.weighted : mine.unweighted).toFixed(2)}{mine.weighted != null && p.gpa?.weighting === 'both' && <span className="ml-1 font-normal text-gray-500">{t(`가중 ${mine.weighted.toFixed(2)}`, `W ${mine.weighted.toFixed(2)}`)}</span>}</span> : <span className="text-gray-300">—</span>}
                      </td>
                      <td className={td} title={t(p.grades?.summary_ko ?? '', p.grades?.summary_en ?? '')}>{gradesShort(p.grades) ?? none}</td>
                      <td className={td} title={t(p.recs?.rule_ko ?? '', p.recs?.rule_en ?? '')}>{recs ? <span className={noLetters ? 'font-semibold text-amber-800' : ''}>{recs}</span> : none}</td>
                      <td className={td}>{platformText(p.platforms) ? <span className={needsOtherApp(p) ? 'font-semibold text-amber-800' : ''}>{platformText(p.platforms)}</span> : none}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-gray-400">
            {t('각 대학(또는 대학 시스템) 공식 입학처 페이지에 적힌 것만 옮겼어요. “안내 없음”은 학교가 공식적으로 밝히지 않았다는 뜻이에요. “이 방식의 내 GPA”는 학업 탭에 적은 과목으로 계산한 참고치이고, 실제로는 학교가 성적표를 보고 직접 계산해요. 학교 이름을 누르면 자세한 설명과 출처가 나와요.', 'Only what each college’s (or system’s) official admissions pages say. “Not stated” means the school has not said so officially. “My GPA that way” is an estimate from the courses you entered; the school does its own calculation. Tap a school for details and sources.')}
            {missing > 0 && t(` 아직 정리하지 못한 학교 ${missing}곳은 표에 없어요.`, ` ${missing} of your schools are not covered yet.`)}
          </p>
        </div>
    </div>
  )
}
