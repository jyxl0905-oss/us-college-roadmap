import { useEffect, useState } from 'react'
import { Calculator, FileText, Mail, Scale, ClipboardList } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import { loadSchoolPolicy, gpaShort, recsShort, gradesShort, platformText, needsOtherApp, policyGpa, type SchoolPolicy } from '../lib/schoolPolicy'
import type { Course } from '../app/appData'

// 학교 상세·지원 학교 상세: 이 학교가 GPA·성적·원서·추천서를 어떻게 다루는지 (공식 페이지에 적힌 것만)
const Src = ({ url }: { url: string | null | undefined }) => url ? <a href={url} target="_blank" rel="noreferrer" className="ml-1 whitespace-nowrap text-[11px] text-blue-600 underline">{t('공식 ↗', 'Official ↗')}</a> : null
const TONE = { yes: 'bg-blue-50 text-blue-800 ring-blue-200', no: 'bg-gray-50 text-gray-700 ring-gray-200', none: 'bg-gray-50 text-gray-500 ring-gray-200' }

export default function PolicyBlock({ schoolId, courses, compact = false }: { schoolId: number; courses?: Course[] | null; compact?: boolean }) {
  const [p, setP] = useState<SchoolPolicy | null>(null)
  useEffect(() => {
    let alive = true
    void loadSchoolPolicy().then((m) => { if (alive) setP(m.get(schoolId) ?? null) })
    return () => { alive = false }
  }, [schoolId])
  if (!p) return null
  const g = gpaShort(p.gpa)
  const mine = courses ? policyGpa(courses, p.gpa) : null
  const recs = recsShort(p.recs)
  const grades = gradesShort(p.grades)
  const plat = platformText(p.platforms)
  const isUc = p.platforms?.list.includes('uc')
  const row = (Icon: typeof Scale, title: string, chip: React.ReactNode, body: string | null | undefined, url: string | null | undefined, extra?: React.ReactNode) => (
    <div className="flex gap-2.5 py-2.5">
      <Icon size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-gray-500" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-gray-900">{title}{chip}</p>
        {body && <p className="mt-1 break-words text-[12.5px] leading-relaxed text-gray-700">{body}<Src url={url} /></p>}
        {!body && url && <p className="mt-0.5"><Src url={url} /></p>}
        {extra}
      </div>
    </div>
  )
  const chip = (text: string, cls = TONE.no) => <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${cls}`}>{text}</span>
  return (
    <div data-policy-block className="rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5">
      <p className="flex items-center gap-1.5 font-semibold text-gray-900"><ClipboardList size={18} strokeWidth={2} className="text-blue-600" />{t('이 학교는 이렇게 달라요', 'How this school differs')}</p>
      {!compact && <p className="mt-0.5 text-xs text-gray-500">{t('GPA를 보는 법, 성적 내는 법, 원서, 추천서는 학교마다 달라요. 학교 공식 페이지에 적힌 것만 옮겼어요.', 'Schools differ on GPA, grade reporting, applications and letters. Only what the school’s official pages say.')}</p>}
      <div className="mt-1 divide-y divide-gray-100">
        {row(Scale, t('GPA 보는 법', 'How GPA is read'), chip(g.label, TONE[g.tone]), p.gpa ? t(p.gpa.summary_ko ?? '', p.gpa.summary_en ?? '') || (g.tone === 'none' ? t('이 학교는 GPA를 다시 계산하는지 공식 페이지에 밝히지 않았어요. 성적표의 과목과 성적을 그대로 본다고 생각하고 준비하세요.', 'This school does not say whether it recalculates GPA. Assume your transcript is read as is.') : null) : null, p.gpa?.source_url,
          mine && (
            <p data-policy-my-gpa className="mt-1.5 inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[12.5px] text-blue-900">
              <Calculator size={13} strokeWidth={2} />
              {t('이 학교 방식으로 본 내 GPA', 'My GPA the way this school counts it')}
              <strong className="tabular-nums">{mine.weighted != null && p.gpa?.weighting === 'weighted' ? mine.weighted.toFixed(2) : mine.unweighted.toFixed(2)}</strong>
              {mine.weighted != null && p.gpa?.weighting === 'both' && <span className="tabular-nums">{t(`(가중 ${mine.weighted.toFixed(2)})`, `(weighted ${mine.weighted.toFixed(2)})`)}</span>}
              <span className="text-[11px] text-blue-700">{t(`참고용 · 과목 ${mine.counted}개 기준`, `estimate · ${mine.counted} courses`)}</span>
            </p>
          ))}
        {(grades || p.grades?.summary_ko) && row(FileText, t('성적 내는 법', 'How grades are sent'), grades ? chip(grades) : null, p.grades ? t(p.grades.summary_ko ?? '', p.grades.summary_en ?? '') : null, p.grades?.source_url)}
        {plat && row(ClipboardList, t('원서', 'Application'), chip(plat, needsOtherApp(p) ? 'bg-amber-50 text-amber-900 ring-amber-200' : TONE.no), needsOtherApp(p) ? t('Common App으로는 지원할 수 없어요. 이 원서를 따로 써야 해요.', 'Not on the Common App — this school needs its own application.') : null, p.platforms?.source_url,
          isUc ? <button onClick={() => navigate('/guide/apply?tab=uc')} className="mt-1 text-[12px] font-semibold text-blue-600 underline">{t('UC 원서가 Common App과 뭐가 다른지 보기 →', 'See how the UC application differs →')}</button> : undefined)}
        {(recs || p.recs?.rule_ko) && row(Mail, t('추천서', 'Recommendations'), recs ? chip(recs, p.recs?.counselor === 'not_accepted' && p.recs.teacher_required === 0 ? 'bg-amber-50 text-amber-900 ring-amber-200' : TONE.no) : null, p.recs ? t(p.recs.rule_ko ?? '', p.recs.rule_en ?? '') : null, p.recs?.source_url)}
        {p.other?.summary_ko && row(ClipboardList, t('그 밖에 알아 둘 것', 'Also worth knowing'), null, t(p.other.summary_ko, p.other.summary_en ?? p.other.summary_ko), p.other.source_url)}
      </div>
      {mine && <p className="mt-1 text-[11px] leading-relaxed text-gray-400">{t('“이 학교 방식으로 본 내 GPA”는 학업 탭에 적은 과목으로 계산한 참고치예요. 학교가 밝히지 않은 부분은 흔한 방식(A−=3.7 등)으로 채웠고, 실제로는 학교가 성적표를 보고 직접 계산해요.', '“My GPA the way this school counts it” is an estimate from the courses you entered. Anything the school does not state uses the common method (A-=3.7, etc.); the school does its own calculation from your transcript.')}</p>}
    </div>
  )
}
