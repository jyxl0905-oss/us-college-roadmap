import { useEffect, useState } from 'react'
import { Calculator, FileText, Mail, PencilLine, Scale } from 'lucide-react'
import { t, getLang } from '../i18n'
import { navigate } from '../lib/router'
import type { School } from '../lib/types'
import { loadAppRecords, type Course } from '../app/appData'
import { loadSchoolPolicy, needsOtherApp, platformText, policyGpa, type SchoolPolicy } from '../lib/schoolPolicy'

export type PolicyRow = { s: School; p: SchoolPolicy }
// 짧은 학교 이름: 괄호 속 풀이는 빼고, 영어 이름 끝에 (UCLA) 같은 약칭이 있으면 그 약칭을 씀
export const shortName = (s: School) => {
  const n = getLang() === 'ko' && s.name_ko ? s.name_ko : s.name
  const abbr = /\(([A-Z][A-Za-z&]{1,9})\)$/.exec(n)
  return abbr ? abbr[1] : n.replace(/\s*\(.*\)$/, '')
}
const nm = shortName
const list = (xs: string[], max = 3) => (xs.length <= max ? xs.join(', ') : `${xs.slice(0, max).join(', ')} ${t(`외 ${xs.length - max}곳`, `+${xs.length - max} more`)}`)
export const myPolicyGpa = (courses: Course[] | null, p: SchoolPolicy) => {
  const r = courses ? policyGpa(courses, p.gpa) : null
  return r ? (r.weighted != null && p.gpa?.weighting !== 'unweighted' ? r.weighted : r.unweighted) : null
}

// 내 목표 학교 기준으로 "그래서 내가 뭘 다르게 준비해야 하나"를 서너 줄로 (학교별 표를 읽기 전에 결론부터)
export default function PolicyDigest({ rows, courses, className = '' }: { rows: PolicyRow[]; courses: Course[] | null; className?: string }) {
  if (rows.length === 0) return null
  const withApp = rows.filter((x) => x.p.platforms?.list.length)
  const other = withApp.filter((x) => needsOtherApp(x.p))
  const common = withApp.length - other.length
  const byApp = new Map<string, string[]>()
  for (const x of other) { const k = platformText(x.p.platforms) ?? ''; byApp.set(k, [...(byApp.get(k) ?? []), nm(x.s)]) }
  const hasUc = other.some((x) => x.p.platforms?.list.includes('uc') || x.p.platforms?.list.includes('csu'))
  const self = rows.filter((x) => x.p.grades?.method === 'self_report' || x.p.grades?.method === 'both')
  const noLetters = rows.filter((x) => x.p.recs?.counselor === 'not_accepted' && x.p.recs.teacher_required === 0)
  const maxTeacher = Math.max(0, ...rows.map((x) => x.p.recs?.teacher_required ?? 0))
  const recalc = rows.filter((x) => x.p.gpa?.recalculates === 'yes')
  const row = (Icon: typeof Scale, key: string, body: React.ReactNode, tone: 'plain' | 'warn' = 'plain') => (
    <li key={key} data-digest={key} className="flex gap-2.5 py-2">
      <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${tone === 'warn' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'}`}><Icon size={13} strokeWidth={2.2} /></span>
      <p className="min-w-0 text-[13px] leading-relaxed text-gray-700">{body}</p>
    </li>
  )
  const b = (s: string) => <strong className="font-semibold text-gray-900">{s}</strong>
  const lines = [
    withApp.length > 0 && row(FileText, 'app', other.length === 0
      ? <>{b(t(`${common}곳 모두 Common App 하나로 지원해요.`, `All ${common} can be reached with the Common App.`))}</>
      : <>
          {b(t(`따로 써야 하는 원서가 ${byApp.size}가지 있어요.`, `${byApp.size} separate application${byApp.size === 1 ? '' : 's'} to fill in.`))}{' '}
          {[...byApp].map(([k, v]) => `${k} — ${list(v)}`).join(' · ')}
          {common > 0 && t(`. 나머지 ${common}곳은 Common App 하나로 돼요.`, `. The other ${common} use the Common App.`)}
          {hasUc && <button onClick={() => navigate('/guide/apply?tab=uc')} className="ml-1 whitespace-nowrap font-semibold text-blue-700 underline">{t('UC 원서는 뭐가 다른가요? →', 'How is the UC application different? →')}</button>}
        </>, other.length ? 'warn' : 'plain'),
    self.length > 0 && row(PencilLine, 'grades', <>
      {b(t(`성적을 내가 직접 입력해야 하는 학교 ${self.length}곳`, `${self.length} school${self.length === 1 ? '' : 's'} where you enter your own grades`))} — {list(self.map((x) => nm(x.s)))}
      {t('. 학업 탭에 과목과 성적을 적어 두면 그대로 옮겨 적으면 돼요.', '. Keep your courses and grades in the Education tab so you can copy them over.')}
    </>),
    (maxTeacher > 0 || noLetters.length > 0) && row(Mail, 'recs', <>
      {maxTeacher > 0 && b(t(`꼭 내야 하는 선생님 추천서는 가장 많은 학교가 ${maxTeacher}장이에요.`, `The most any school requires is ${maxTeacher} teacher letter${maxTeacher === 1 ? '' : 's'}.`))}
      {noLetters.length > 0 && <>{maxTeacher > 0 && ' '}{t(`추천서를 안 받는 학교 ${noLetters.length}곳`, `${noLetters.length} take no letters`)} — {list(noLetters.map((x) => nm(x.s)))}</>}
    </>),
    recalc.length > 0 && row(Calculator, 'gpa', <>
      {b(t(`GPA를 자기 방식으로 다시 계산하는 학교 ${recalc.length}곳`, `${recalc.length} school${recalc.length === 1 ? ' recalculates' : 's recalculate'} your GPA ${recalc.length === 1 ? 'its' : 'their'} own way`))} — {list(recalc.map((x) => { const g = myPolicyGpa(courses, x.p); return g != null ? t(`${nm(x.s)} 내 GPA ${g.toFixed(2)}`, `${nm(x.s)} (my GPA ${g.toFixed(2)})`) : nm(x.s) }))}
    </>),
  ].filter(Boolean)
  if (lines.length === 0) return null
  return <ul data-policy-digest className={`divide-y divide-gray-100 ${className}`}>{lines}</ul>
}

// 목표 학교 화면용 카드: 목표 학교를 정하면 그 학교들 기준으로 바로 보여 줌
export function TargetPolicyCard({ userId, schools, className = '' }: { userId: string; schools: School[]; className?: string }) {
  const [map, setMap] = useState<Map<number, SchoolPolicy> | null>(null)
  const [courses, setCourses] = useState<Course[] | null>(null)
  useEffect(() => {
    void loadSchoolPolicy().then(setMap)
    loadAppRecords(userId).then((r) => setCourses(r.courses)).catch(() => { /* 과목을 못 불러오면 GPA 참고치만 빠짐 */ })
  }, [userId])
  if (!map) return null
  const rows = schools.map((s) => ({ s, p: map.get(s.id) })).filter((x) => x.p) as PolicyRow[]
  if (rows.length === 0) return null
  return (
    <div data-target-policy className={`rounded-2xl border-2 border-gray-200 bg-white px-4 pb-2 pt-3.5 ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-900"><Scale size={16} strokeWidth={2} />{t('내 목표 학교에 맞춘 준비', 'What my target schools need')}</p>
        <button onClick={() => navigate('/app/colleges?view=policy')} className="shrink-0 text-[12px] font-semibold text-blue-600 underline">{t('학교별로 보기 →', 'By school →')}</button>
      </div>
      <PolicyDigest rows={rows} courses={courses} className="mt-1" />
      {rows.length < schools.length && <p className="pb-1.5 text-[11px] text-gray-400">{t(`공식 페이지를 정리한 ${rows.length}곳 기준이에요.`, `Based on the ${rows.length} schools we have covered.`)}</p>}
    </div>
  )
}
