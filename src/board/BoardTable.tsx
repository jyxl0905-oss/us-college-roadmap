import { useEffect, useState } from 'react'
import type { School } from '../lib/types'
import type { ProfileRow } from '../lib/profile'
import type { Essay } from '../app/appData'
import { supabase } from '../lib/supabase'
import { loadSchoolReqs, type SchoolReq } from '../lib/schoolReqs'
import { loadFees, type FeeRow } from '../report/AppFeeCalculator'
import { OFFERED } from '../browse/InterviewBlock'
import SchoolLogo from '../browse/SchoolLogo'
import { t, getLang } from '../i18n'
import { offeredRounds, roundLabels, roundSlots, roundTiming, statusLabels, timingLabel, dDay, fitOrder, fitLabels, type ApplicationRow, type AppStatus, type Round, type Fit } from './boardLogic'

// 지원 학교 표 — 학교마다 지원 방식·마감 시기·시험·에세이·추천인·인터뷰·원서비·할 일·상태를 한 줄로.
// 시험·인터뷰·원서비·마감 시기는 각 대학 공식 자료, 에세이·추천인·할 일은 학생이 적어 둔 기록. 추천·판단 없음
const TEST: Record<string, [string, string]> = { 'test-required': ['필수', 'Required'], 'test-optional': ['선택', 'Optional'], 'test-free': ['안 봄', 'Not considered'] }
const STATUSES: AppStatus[] = ['preparing', 'submitted', 'waiting', 'accepted', 'waitlisted', 'deferred', 'rejected']
const ROUND_ORDER: (Round | null)[] = ['ed', 'rea', 'ea', 'ed2', 'rd', null]
// 분류 점 색 — 지원 학교 상세와 같은 사용자 지정 4단계 색
const FIT_DOT: Record<Fit, string> = { reach: '#E74C3C', hard_target: '#F39C12', target: '#F1C40F', safety: '#27AE60' }
// 표에서는 짧은 이름만(뜻은 위 '내 리스트 균형'에 함께 적혀 있음)
const FIT_SHORT: Record<Fit, string> = { reach: 'Reach', hard_target: 'Hard Target', target: 'Target', safety: 'Safety' }
const usd = (n: number) => `$${n.toLocaleString('en-US')}`
const none = <span className="text-gray-300">—</span>

interface Props {
  userId: string
  demo: boolean
  profile: ProfileRow
  schools: School[]
  essays: Essay[]
  appFor: (schoolId: number) => ApplicationRow | undefined
  completion: (s: School) => { done: number; total: number }
  onPatch: (schoolId: number, patch: Partial<ApplicationRow>) => void
  onOpen: (schoolId: number) => void
}

export default function BoardTable({ userId, demo, profile, schools, essays, appFor, completion, onPatch, onOpen }: Props) {
  const [reqs, setReqs] = useState<Map<number, SchoolReq>>(new Map())
  const [fees, setFees] = useState<Map<number, FeeRow>>(new Map())
  const [recs, setRecs] = useState<{ school_ids: number[]; status: string }[]>([])
  useEffect(() => {
    void loadSchoolReqs().then(setReqs)
    void loadFees().then((d) => setFees(new Map(d.schools.map((r) => [r.id, r]))))
    if (demo || !supabase) return
    supabase.from('recommenders').select('school_ids, status').eq('user_id', userId).then(({ data }) => setRecs((data ?? []) as { school_ids: number[]; status: string }[]))
  }, [userId, demo])

  const intl = profile.applicant_status !== 'domestic'
  const feeOf = (id: number) => { const f = fees.get(id); return f ? (intl ? f.fee : f.fee_dom ?? f.fee) : null }
  const rows = [...schools].sort((a, b) => ROUND_ORDER.indexOf(appFor(a.id)?.round ?? null) - ROUND_ORDER.indexOf(appFor(b.id)?.round ?? null))
  const feeKnown = rows.map((s) => feeOf(s.id)).filter((n): n is number => n != null)
  const th = 'whitespace-nowrap px-2 py-2 text-left text-[11px] font-semibold text-gray-500'
  const td = 'whitespace-nowrap px-2 py-2 align-middle'
  const sel = 'rounded-lg border border-gray-200 bg-white px-1.5 py-1 text-[12px] text-gray-900 focus:border-blue-600 focus:outline-none'

  return (
    <div data-board-table className="mt-4">
      <p className="text-[11px] text-gray-400 md:hidden">{t('옆으로 밀어 보세요 →', 'Swipe sideways →')}</p>
      <div className="mt-1 overflow-x-auto rounded-xl border-2 border-gray-200 bg-white">
        <table className="w-full min-w-[960px] border-collapse text-[12.5px] text-gray-800">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className={`${th} sticky left-0 z-10 bg-gray-50`}>{t('학교', 'School')}</th>
              <th className={th}>{t('내 분류', 'My label')}</th>
              <th className={th}>{t('지원 방식', 'Round')}</th>
              <th className={th}>{t('마감 시기', 'Deadline')}</th>
              <th className={th}>{t('시험 점수', 'Tests')}</th>
              <th className={th}>{t('내 에세이', 'My essays')}</th>
              <th className={th}>{t('추천인', 'Recommenders')}</th>
              <th className={th}>{t('인터뷰', 'Interview')}</th>
              <th className={`${th} text-right`}>{t('원서비', 'App fee')}</th>
              <th className={th}>{t('할 일', 'To-dos')}</th>
              <th className={th}>{t('상태', 'Status')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const app = appFor(s.id)
              const offered = offeredRounds(s)
              const timing = roundTiming(s, app?.round ?? null)
              const dd = dDay(app?.student_deadline)
              const mine = essays.filter((e) => e.school_id === s.id)
              const essayDone = mine.filter((e) => e.status === 'done').length
              const recN = recs.filter((r) => r.status !== 'declined' && r.school_ids?.includes(s.id)).length
              const iv = reqs.get(s.id)?.interview?.offered ?? null
              const fee = feeOf(s.id)
              const { done, total } = completion(s)
              const test = s.test_policy ? TEST[s.test_policy] : null
              return (
                <tr key={s.id} data-board-row={s.id} className="border-b border-gray-100 last:border-0">
                  <td className={`${td} sticky left-0 z-10 max-w-[150px] bg-white md:max-w-[200px]`}>
                    <button onClick={() => onOpen(s.id)} className="flex w-full items-center gap-2 text-left" title={s.name}>
                      <SchoolLogo schoolId={s.id} name={s.name} size={22} />
                      <span className="min-w-0 truncate font-semibold text-gray-900 underline-offset-2 hover:underline">{getLang() === 'en' ? s.name : s.name_ko || s.name}</span>
                    </button>
                  </td>
                  <td className={td}>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: app?.fit ? FIT_DOT[app.fit] : 'transparent', boxShadow: app?.fit ? undefined : 'inset 0 0 0 1px #cbd5e1' }} />
                      <select data-board-fit aria-label={t('내 분류', 'My label')} value={app?.fit ?? ''} onChange={(e) => onPatch(s.id, { fit: (e.target.value || null) as Fit | null })} className={sel}>
                        <option value="">{t('미정', 'Not set')}</option>
                        {fitOrder.map((f) => <option key={f} value={f} title={fitLabels[f]}>{FIT_SHORT[f]}</option>)}
                      </select>
                    </span>
                  </td>
                  <td className={td}>
                    <select aria-label={t('지원 방식', 'Round')} value={app?.round ?? ''} onChange={(e) => onPatch(s.id, { round: (e.target.value || null) as Round | null })} className={sel}>
                      <option value="">{t('미정', 'Not set')}</option>
                      {offered.map((o) => <option key={o.round} value={o.round}>{roundLabels[o.round]}</option>)}
                    </select>
                  </td>
                  <td className={td}>
                    {timing ? <span>{timingLabel(timing)}</span> : app?.round ? none : <span className="text-gray-400">{t('방식부터 고르기', 'Pick a round')}</span>}
                    {dd !== null && dd >= 0 && <span className={`ml-1.5 font-semibold ${dd <= 14 ? 'text-red-600' : 'text-blue-700'}`}>D-{dd}</span>}
                  </td>
                  <td className={td}>{test ? t(test[0], test[1]) : none}</td>
                  <td className={td} title={s.essay_req ?? undefined}>
                    {mine.length > 0 ? <span>{t(`${mine.length}개 중 ${essayDone}개 완료`, `${essayDone} of ${mine.length} done`)}</span>
                      : s.essay_req ? <span className="text-gray-400">{t('아직 안 적음', 'None added yet')}</span> : none}
                  </td>
                  <td className={td}>{recN > 0 ? t(`${recN}명 연결`, `${recN} linked`) : none}</td>
                  <td className={td}>{iv ? t(OFFERED[iv].ko, OFFERED[iv].en) : none}</td>
                  <td className={`${td} text-right tabular-nums`}>{fee != null ? (fee === 0 ? t('무료', 'Free') : usd(fee)) : none}</td>
                  <td className={td}>
                    {total > 0 ? (
                      <span className="flex items-center gap-1.5">
                        <span className="h-1.5 w-12 overflow-hidden rounded-full bg-gray-100"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${Math.round((done / total) * 100)}%` }} /></span>
                        <span className="tabular-nums text-gray-500">{done}/{total}</span>
                      </span>
                    ) : none}
                  </td>
                  <td className={td}>
                    <select aria-label={t('상태', 'Status')} value={app?.status ?? 'preparing'} onChange={(e) => onPatch(s.id, { status: e.target.value as AppStatus })} className={sel}>
                      {STATUSES.map((k) => <option key={k} value={k}>{statusLabels[k]}</option>)}
                    </select>
                  </td>
                </tr>
              )
            })}
          </tbody>
          {feeKnown.length > 0 && (
            <tfoot>
              <tr className="border-t border-gray-200 bg-gray-50 text-[12px]">
                <td className={`${td} sticky left-0 z-10 bg-gray-50 font-semibold text-gray-700`}>{t(`${rows.length}곳`, `${rows.length} schools`)}</td>
                <td colSpan={7} className={`${td} text-right text-gray-500`}>{t(`원서비 합계 (${feeKnown.length}곳 기준)`, `App fees total (${feeKnown.length} schools)`)}</td>
                <td data-board-fee-total className={`${td} text-right font-bold tabular-nums text-gray-900`}>{usd(feeKnown.reduce((a, b) => a + b, 0))}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <details data-board-rounds className="mt-2 text-[12px] text-gray-600">
        <summary className="cursor-pointer font-semibold text-gray-700">{t('지원 방식마다 뭐가 다른가요?', 'How do the rounds differ?')}</summary>
        <ul className="mt-1 flex flex-col gap-0.5">
          {roundSlots.filter(({ round }) => schools.some((s) => offeredRounds(s).some((o) => o.round === round))).map(({ round, label, rule }) => (
            <li key={round}><span className="font-semibold text-gray-800">{label}</span> — {rule}</li>
          ))}
        </ul>
      </details>
      <p className="mt-2 text-[11px] leading-relaxed text-gray-500">
        {t('마감은 대략의 시기만 보여 줘요 — 정확한 날짜는 꼭 학교 공식 페이지에서 확인하세요. 시험·인터뷰·원서비는 각 대학 공식 자료이고, 분류·에세이·추천인·할 일은 내가 직접 정하고 적어 둔 기록이에요(툴은 합격 가능성을 계산하지 않아요). 추천서를 몇 장 내야 하는지, GPA를 어떻게 보는지는 바로 아래 “학교마다 다른 점”에서 볼 수 있어요.',
          'Deadlines show the rough timing only — always confirm exact dates on the school’s official page. Tests, interview and fees come from each college’s official materials; labels, essays, recommenders and to-dos are your own (the tool does not estimate admission chances). How many recommendations each college takes, and how it reads GPA, is in “How each school differs” just below.')}
      </p>
    </div>
  )
}
