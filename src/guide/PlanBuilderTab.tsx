import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowDown, ArrowUp, ClipboardList, ExternalLink, ListOrdered, Search, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { t } from '../i18n'
import { navigate, slugify } from '../lib/router'
import type { ProfileRow } from '../lib/profile'
import type { School } from '../lib/types'
import { timingLabel } from '../lib/academics'
import { costFor } from '../browse/CostBlock'
import { useUsSchools } from '../browse/UsStudentBlock'
import { loadUsData } from '../browse/UsStudentBlock'
import SchoolLogo from '../browse/SchoolLogo'
import { PLANS, REA_RULES, type PlanKey } from './applyPlansContent'
import { buildPlan, type PlanRow } from './applyPlanLogic'

// 순위별 지원 계획 — 가고 싶은 순서대로 최대 4곳을 고르면, 공식 규칙만으로 "어느 학교에 어떤 방식으로" 낼지 정리해 줌
// 참고용: 합격 가능성은 계산하지 않고, 최종 확인은 각 학교 공식 페이지에서
const MAX = 4
const KEY = 'apply_plan_picks'
const fmt$ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const planName = (k: PlanKey) => PLANS.find((x) => x.key === k)!.short
const chipClass: Record<PlanKey, string> = {
  ed: 'bg-red-100 text-red-800', ed2: 'bg-red-100 text-red-800',
  rea: 'bg-amber-100 text-amber-900', ea: 'bg-green-100 text-green-800',
  rd: 'bg-gray-200 text-gray-800', rolling: 'bg-gray-200 text-gray-800',
}

export default function PlanBuilderTab({ profile, schools }: { profile: ProfileRow | null; schools: School[] | null }) {
  const [picks, setPicks] = useState<number[]>(() => {
    try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.map(Number).filter(Number.isFinite).slice(0, MAX) : [] } catch { return [] }
  })
  const [q, setQ] = useState('')
  const [pub, setPub] = useState<Map<number, boolean> | null>(null)
  useEffect(() => { void loadUsData().then((m) => setPub(new Map(m.schools.map((x) => [x.id, x.public])))) }, [])
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(picks)) } catch { /* ignore */ } }, [picks])

  const byId = useMemo(() => new Map((schools ?? []).map((s) => [s.id, s])), [schools])
  const ranked = picks.map((id) => byId.get(id)).filter(Boolean) as School[]
  const targets = (profile?.target_school_ids ?? []).map((id) => byId.get(id)).filter(Boolean) as School[]
  const search = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle || !schools) return []
    return schools.filter((s) => !picks.includes(s.id) && `${s.name} ${s.name_ko ?? ''}`.toLowerCase().includes(needle)).slice(0, 6)
  }, [q, schools, picks])
  const add = (id: number) => setPicks((v) => (v.includes(id) || v.length >= MAX ? v : [...v, id]))
  const remove = (id: number) => setPicks((v) => v.filter((x) => x !== id))
  const move = (i: number, d: -1 | 1) => setPicks((v) => { const n = [...v]; const j = i + d; if (j < 0 || j >= n.length) return v; [n[i], n[j]] = [n[j], n[i]]; return n })

  const rows: PlanRow[] = useMemo(() => (pub ? buildPlan(ranked, (id) => pub.get(id)) : []), [pub, picks, byId]) // eslint-disable-line react-hooks/exhaustive-deps
  const top = rows[0]
  const intl = profile ? profile.applicant_status !== 'domestic' : true
  const reaRule = top?.plan === 'rea' ? REA_RULES.find((r) => top.school.name.includes(r.school)) : undefined
  const topCost = top && intl ? costFor(top.school.id) : undefined
  const topUs = useUsSchools(!intl)?.get(top?.school.id ?? -1)
  // 마감이 8~12월인 RD(예: UC 11월 말)는 가을 쪽에 같이 보여줌
  const earlyRd = (r: PlanRow) => r.plan === 'rd' && Number(r.timing?.match(/^(\d{1,2})월/)?.[1] ?? 0) >= 8
  const fall = rows.filter((r) => (r.plan && ['ed', 'rea', 'ea', 'rolling'].includes(r.plan)) || earlyRd(r))
  const winter = rows.filter((r) => r.plan === 'rd' && !earlyRd(r))
  const backup = rows.find((r) => r.ed2Backup)
  const nameOf = (s: School) => t(s.name_ko ?? s.name, s.name)

  // 이 계획을 내 원서 → 지원 표에 옮기기 (로그인한 학생, 목표 학교에 있는 학교만). 분류·상태·직접 적은 마감일은 건드리지 않음
  const [uid, setUid] = useState<string | null>(null)
  const [applying, setApplying] = useState(false)
  useEffect(() => { void supabase?.auth.getSession().then(({ data }) => setUid(data.session?.user.id ?? null)) }, [])
  const targetIds = new Set(profile?.target_mode === 'schools' ? profile.target_school_ids : [])
  const movable = rows.filter((r) => r.plan && r.plan !== 'rolling' && targetIds.has(r.school.id))
  const applyToBoard = async () => {
    if (!supabase || !uid || applying || movable.length === 0) return
    const summary = movable.map((r) => `${nameOf(r.school)} → ${planName(r.plan!)}`).join('\n')
    if (!window.confirm(t(`지원 표의 지원 방식을 이 계획대로 바꿀까요?\n\n${summary}`, `Set these rounds in your application table?\n\n${summary}`))) return
    setApplying(true)
    const ids = movable.map((r) => r.school.id)
    const { data: existing, error: readErr } = await supabase.from('applications').select('school_id').eq('user_id', uid).in('school_id', ids)
    let failed = !!readErr
    const have = new Set((existing ?? []).map((x) => Number(x.school_id)))
    for (const r of failed ? [] : movable) {
      const now = new Date().toISOString()
      const { error } = have.has(r.school.id)
        ? await supabase.from('applications').update({ round: r.plan, updated_at: now }).eq('user_id', uid).eq('school_id', r.school.id)
        : await supabase.from('applications').insert({ user_id: uid, school_id: r.school.id, round: r.plan, status: 'preparing', updated_at: now })
      if (error) failed = true
    }
    setApplying(false)
    if (failed) { alert(t('저장하지 못했어요. 네트워크를 확인하고 다시 시도해주세요.', 'Could not save. Check your connection and try again.')); return }
    navigate('/app/colleges')
  }
  const line = (r: PlanRow) => `${nameOf(r.school)} — ${planName(r.plan!)}${r.timing && r.plan !== 'rolling' ? ` (${timingLabel(r.timing)})` : ''}`

  return (
    <>
      <h2 className="mt-4 flex items-center gap-1.5 text-sm font-bold text-gray-900"><ListOrdered size={16} strokeWidth={2} />{t('순위별 지원 계획', 'Plan by priority')}</h2>
      <p className="mt-1 text-[12.5px] leading-relaxed text-gray-600">
        {t('정말 가고 싶은 순서대로 1순위부터 최대 4곳을 고르세요. 학교마다 되는 지원 방식과 공식 규칙(ED는 한 곳·구속력, REA 제한 등)에 맞춰, 조기 지원 카드를 어디에 쓰는 게 규칙상 맞는지 정리해 줘요.', 'Pick up to 4 schools in the order you truly want them. Using each school’s plans and the official rules (one binding ED, REA restrictions, …), this lays out where each early option fits.')}
      </p>
      <p className="mt-2 flex gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[12.5px] leading-relaxed text-amber-900">
        <AlertTriangle size={15} className="mt-0.5 shrink-0" />
        <span><strong>{t('참고용이에요.', 'For reference only.')}</strong> {t('합격 가능성은 계산하지 않고, 공개된 규칙만으로 순서를 정리한 거예요. 규칙은 학교마다, 해마다 달라질 수 있으니 실제로 지원하기 전에 각 학교 공식 페이지를 확인하고 가족·카운슬러와 상의하세요.', 'It doesn’t estimate admission chances — it only arranges your choices by published rules. Rules differ by school and year, so confirm on each official page and talk with your family and counselor before applying.')}</span>
      </p>

      {/* 순위 고르기 */}
      <div className="mt-3 rounded-2xl border-2 border-gray-200 bg-white px-4 py-3">
        {ranked.length > 0 && (
          <ol className="flex flex-col gap-1.5">
            {ranked.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2 rounded-lg bg-gray-50 px-2.5 py-1.5">
                <span className="w-11 shrink-0 text-[12px] font-bold text-blue-700">{t(`${i + 1}순위`, `#${i + 1}`)}</span>
                <SchoolLogo schoolId={s.id} name={s.name} size={22} />
                <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-gray-900">{nameOf(s)}</span>
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={t('순위 올리기', 'Move up')} className="p-1 text-gray-500 disabled:opacity-25"><ArrowUp size={15} /></button>
                <button onClick={() => move(i, 1)} disabled={i === ranked.length - 1} aria-label={t('순위 내리기', 'Move down')} className="p-1 text-gray-500 disabled:opacity-25"><ArrowDown size={15} /></button>
                <button onClick={() => remove(s.id)} aria-label={t('빼기', 'Remove')} className="p-1 text-gray-400"><X size={15} /></button>
              </li>
            ))}
          </ol>
        )}
        {ranked.length < MAX && (
          <>
            <div className={`relative ${ranked.length ? 'mt-2' : ''}`}>
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(`${ranked.length + 1}순위 학교 검색`, `Search for choice #${ranked.length + 1}`)} className="w-full rounded-lg border-2 border-gray-200 bg-white py-1.5 pl-8 pr-2 text-[13px]" />
            </div>
            {search.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {search.map((s) => <button key={s.id} onClick={() => { add(s.id); setQ('') }} className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700">+ {nameOf(s)}</button>)}
              </div>
            )}
            {!q && targets.filter((s) => !picks.includes(s.id)).length > 0 && (
              <div className="mt-2">
                <p className="text-[11px] text-gray-400">{t('내 목표 학교에서 고르기', 'From your target schools')}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {targets.filter((s) => !picks.includes(s.id)).slice(0, 12).map((s) => <button key={s.id} onClick={() => add(s.id)} className="rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700">+ {nameOf(s)}</button>)}
                </div>
              </div>
            )}
          </>
        )}
        {ranked.length >= MAX && <p className="mt-1.5 text-[11px] text-gray-400">{t('최대 4곳까지예요. 순서는 화살표로 바꿀 수 있어요.', 'Up to 4 schools. Use the arrows to reorder.')}</p>}
      </div>

      {/* 결과 */}
      {rows.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-bold text-gray-900">{t('규칙에 맞춘 지원 방식', 'Plans that fit the rules')}</h3>
          {uid && movable.length > 0 && (
            <div data-plan-to-board className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border-2 border-blue-100 bg-blue-50 px-3 py-2.5">
              <p className="min-w-0 flex-1 text-[12.5px] leading-snug text-blue-900">{t(`목표 학교에 있는 ${movable.length}곳의 지원 방식을 내 지원 표에 그대로 옮길 수 있어요.`, `Copy the rounds for ${movable.length} of your target schools into your application table.`)}</p>
              <button onClick={() => void applyToBoard()} disabled={applying} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-[12.5px] font-bold text-white active:bg-blue-700 disabled:opacity-60"><ClipboardList size={14} strokeWidth={2} />{t('지원 표에 반영', 'Save to table')}</button>
            </div>
          )}
          <div className="mt-2 flex flex-col gap-2">
            {rows.map((r) => (
              <div key={r.school.id} className="rounded-2xl border-2 border-gray-200 bg-white px-3.5 py-3">
                <div className="flex items-center gap-2">
                  <span className="shrink-0 text-[12px] font-bold text-blue-700">{t(`${r.rank}순위`, `#${r.rank}`)}</span>
                  <button onClick={() => navigate(`/schools/${slugify(r.school.name)}`)} className="min-w-0 flex-1 truncate text-left text-[14px] font-bold text-gray-900 hover:underline">{nameOf(r.school)}</button>
                  {r.plan
                    ? <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold ${chipClass[r.plan]}`}>{planName(r.plan)}{r.timing && r.plan !== 'rolling' && <span className="ml-1 font-medium opacity-80">{timingLabel(r.timing)}</span>}</span>
                    : <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-[12px] font-semibold text-gray-500">{t('확인 필요', 'To verify')}</span>}
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-gray-700">{t(r.why[0], r.why[1])}</p>
                {r.notes.length > 0 && (
                  <ul className="mt-1.5 flex flex-col gap-1">
                    {r.notes.map((x, i) => <li key={i} className="flex gap-1.5 text-[12px] leading-snug text-gray-600"><span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-gray-400" />{t(x[0], x[1])}</li>)}
                  </ul>
                )}
                {r.rank === 1 && r.plan === 'ed' && (
                  <ul className="mt-2 flex flex-col gap-1 rounded-lg bg-amber-50 px-3 py-2 text-[12px] leading-snug text-amber-900">
                    {topCost?.total && <li>{t(`1년 총비용(공식) ${fmt$(topCost.total)}`, `Official yearly cost ${fmt$(topCost.total)}`)}</li>}
                    {topUs?.coa && <li>{t(`미국 학생 기준 1년 총비용 ${fmt$(topUs.coa)}${topUs.net_price != null ? ` · 평균 실제 부담액 ${fmt$(Math.max(0, topUs.net_price))}` : ''} (미 교육부)`, `Yearly cost for U.S. students ${fmt$(topUs.coa)}${topUs.net_price != null ? ` · avg. net price ${fmt$(Math.max(0, topUs.net_price))}` : ''} (U.S. Dept. of Education)`)}</li>}
                    {intl && r.school.need_blind_intl === false && <li>{t('국제학생은 need-aware예요. 재정지원을 신청하면 심사에 영향을 줄 수 있어요.', 'Need-aware for international students — applying for aid can affect admission.')}</li>}
                    {profile?.sat_status === 'none' && r.school.test_policy === 'test-required' && <li>{t('시험 점수 제출이 필수인데, 아직 SAT 계획이 없어요.', 'Test scores are required and you have no SAT plan yet.')}</li>}
                    <li>{t('ED 전에 스스로 확인: 다른 학교에 다 붙어도 여기를 고를 건가요?', 'Before ED, ask yourself: would you still choose this school if every other one admitted you?')}</li>
                  </ul>
                )}
                {r.rank === 1 && reaRule && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[12px] leading-snug text-amber-900">
                    {t(reaRule.allows[0], reaRule.allows[1])} <a href={reaRule.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 underline">{t('공식', 'Official')}<ExternalLink size={10} /></a>
                  </p>
                )}
                {r.school.deadlines_source_url && (
                  <a href={r.school.deadlines_source_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-blue-600 underline">{t('이 학교 공식 마감·지원 방식 페이지', 'Official deadlines & plans page')}<ExternalLink size={10} /></a>
                )}
              </div>
            ))}
          </div>

          {/* 시간 순서 */}
          <h3 className="mt-5 text-sm font-bold text-gray-900">{t('시간 순서로 보면', 'In time order')}</h3>
          <ol className="mt-2 flex flex-col gap-2 rounded-2xl border-2 border-gray-200 bg-white px-4 py-3 text-[12.5px] leading-relaxed text-gray-700">
            {fall.length > 0 && (
              <li><p className="font-bold text-gray-900">{t('① 가을 (10~12월) — 조기 지원·마감이 이른 학교', '① Fall (Oct–Dec) — early applications and early deadlines')}</p>
                <ul className="mt-0.5 list-disc pl-4">{fall.map((r) => <li key={r.school.id}>{line(r)}</li>)}</ul></li>
            )}
            {top?.plan && ['ed', 'rea', 'ea'].includes(top.plan) && (
              <li><p className="font-bold text-gray-900">{t('② 12월 중순~1월 — 조기 결과', '② Mid-Dec to Jan — early decisions')}</p>
                <ul className="mt-0.5 list-disc pl-4">
                  {top.plan === 'ed'
                    ? <li>{t(`${nameOf(top.school)} 합격 → 재정지원 결과를 확인하고 다른 원서를 모두 철회하면 끝이에요.`, `Admitted to ${nameOf(top.school)} → confirm the aid offer, withdraw all other applications, done.`)}</li>
                    : <li>{t(`${nameOf(top.school)} 합격 → 구속력이 없어서 5월 1일까지 다른 결과와 비교할 수 있어요.`, `Admitted to ${nameOf(top.school)} → non-binding, so you can compare offers until May 1.`)}</li>}
                  <li>{t('불합격 → 그해 그 학교는 끝이에요(같은 해 RD 재지원 불가). 보류 → 보통 RD에서 다시 심사받아요.', 'Denied → final for the year (no RD reapplication). Deferred → usually reviewed again in RD.')}</li>
                  {backup && <li>{t(`불합격·보류라면 ${nameOf(backup.school)}에 ED2를 쓸지 정해요.`, `If denied or deferred, decide whether to use ED2 at ${nameOf(backup.school)}.`)}</li>}
                </ul></li>
            )}
            {winter.length > 0 && (
              <li><p className="font-bold text-gray-900">{t('③ 1월~ — 정시(RD) 마감', '③ January onward — Regular Decision deadlines')}</p>
                <ul className="mt-0.5 list-disc pl-4">{winter.map((r) => <li key={r.school.id}>{line(r)}</li>)}</ul></li>
            )}
            <li><p className="font-bold text-gray-900">{t('④ 3월 말~4월 초 결과 → 5월 1일까지 한 곳만 등록', '④ Decisions late Mar–early Apr → commit to one school by May 1')}</p></li>
          </ol>
          <p className="mt-2 text-[11.5px] leading-relaxed text-gray-500">
            {t('여기 고른 4곳만 지원하라는 뜻이 아니에요. 조기 지원 카드를 어디에 쓸지만 정리한 거고, 나머지 학교는 보통 RD로 함께 지원해요(Common App은 최대 20곳). 공립·사립 구분은 미 교육부 College Scorecard 기준이에요.', 'This doesn’t mean applying to only these 4 — it just places your early options; most students also apply RD to more schools (Common App allows up to 20). Public/private status comes from the U.S. Department of Education’s College Scorecard.')}
          </p>
        </>
      )}
      {rows.length === 0 && ranked.length === 0 && (
        <p className="mt-3 rounded-2xl border-2 border-dashed border-gray-200 bg-white px-4 py-4 text-[13px] text-gray-600">{t('위에서 1순위 학교부터 골라 보세요. 고르는 즉시 아래에 정리돼요.', 'Start by picking your first choice above — the plan appears right away.')}</p>
      )}
    </>
  )
}
