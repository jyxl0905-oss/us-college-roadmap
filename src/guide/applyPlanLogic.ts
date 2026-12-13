import type { School } from '../lib/types'
import type { PlanKey } from './applyPlansContent'
import { timingLabel } from '../lib/academics'

// 순위별 지원 계획 — 규칙 기반 (합격 가능성 계산 없음)
// 쓰는 것: 학교별 지원 방식(공식 입학처 확인분), ED 구속력·한 곳 규칙(Common App·NACAC), REA·SCEA 제한(각 대학 공식 페이지), 공립/사립 구분(College Scorecard)
// 원칙: ① 구속력 있는 ED는 1순위에만 배정 ② REA·SCEA 제한과 부딪히면 안전한 쪽(RD)으로 ③ 확인 안 된 학교는 배정하지 않고 "확인 필요"

type KE = [string, string]
export interface PlanRow { school: School; rank: number; plan: PlanKey | null; timing: string | null; why: KE; notes: KE[]; ed2Backup: boolean }

// 다른 사립대 조기 지원까지 막는 REA·SCEA (Harvard·Stanford·Yale·Princeton·Caltech) / ED만 막는 곳 (Notre Dame·Georgetown)
const STRICT_REA = new Set([1, 3, 4, 5, 11])
const nm = (s: School): KE => [s.name_ko ?? s.name, s.name]
export const hasPlanData = (s: School) => s.ed_offered !== undefined && s.ed_offered !== null
const isRolling = (s: School) => !!s.rd_timing && s.rd_timing.startsWith('롤링')

export function buildPlan(ranked: School[], isPublic: (id: number) => boolean | undefined): PlanRow[] {
  const rows: PlanRow[] = []
  let edBy: School | null = null // ED를 쓴 학교(1순위만)
  let strictBy: School | null = null // 제한이 강한 REA·SCEA를 쓴 학교
  let noEdBy: School | null = null // ED만 막는 REA/EA를 쓴 학교
  let privateEarly = false // 사립(또는 구분 미확인) 학교에 조기 지원을 배정했는지

  ranked.forEach((s, i) => {
    const [ko, en] = nm(s)
    const notes: KE[] = []
    const regular = (): { plan: PlanKey; timing: string | null } => ({ plan: isRolling(s) ? 'rolling' : 'rd', timing: s.rd_timing ?? null })
    let plan: PlanKey | null
    let timing: string | null = null
    let why: KE

    if (!hasPlanData(s)) {
      rows.push({ school: s, rank: i + 1, plan: null, timing: null, ed2Backup: false, notes, why: ['이 학교의 지원 방식은 아직 확인하지 못했어요. 입학처 공식 페이지에서 확인하세요.', 'We haven’t verified this school’s plans yet — check its admissions site.'] })
      return
    }

    if (i === 0 && s.ed_offered) {
      plan = 'ed'; timing = s.ed_timing ?? null; edBy = s
      why = ['1순위이고 ED가 있어요. ED는 "합격하면 꼭 간다"는 약속이라 1순위에만 쓰는 카드예요.', 'Your first choice offers ED. ED is a binding promise, so it belongs only on a true first choice.']
      notes.push(['합격하면 다른 원서를 모두 철회해야 해요. 비용을 감당할 수 있는지 가족과 먼저 확인하세요.', 'If admitted you must withdraw all other applications — confirm the cost with your family first.'])
      if (s.ed2_offered) notes.push(['11월까지 준비가 덜 됐다면 같은 학교의 ED2(1월)도 있어요.', 'If you’re not ready by November, this school also offers ED2 (January).'])
    } else if (s.rea_offered) {
      const strict = STRICT_REA.has(s.id)
      const blocker = edBy ?? strictBy ?? (strict && (noEdBy || privateEarly) ? rows.find((r) => (r.plan === 'ea' || r.plan === 'rea') && isPublic(r.school.id) !== true)?.school ?? null : null)
      if (blocker) {
        ({ plan, timing } = regular())
        const [bko, ben] = nm(blocker)
        why = strict
          ? [`REA·SCEA는 다른 사립대 조기 지원과 같이 낼 수 없어요. 더 높은 순위인 ${bko}의 조기 지원을 지키려면 여기는 RD예요.`, `REA/SCEA can’t be combined with early plans at other private colleges. To keep your early application at ${ben}, apply here RD.`]
          : [`이 학교의 조기 지원은 다른 학교 ED(또는 제한 있는 REA)와 같이 낼 수 없어요. ${bko}를 우선하면 여기는 RD예요.`, `This school’s early plan can’t be combined with ED (or a restrictive REA) elsewhere. With ${ben} first, apply here RD.`]
      } else {
        plan = 'rea'; timing = s.ea_timing ?? null
        if (strict) strictBy = s; else { noEdBy = s; privateEarly = true }
        why = strict
          ? [`구속력 없이 일찍 결과를 받는 방식이에요. 대신 ${ko}는 다른 사립대 조기 지원을 막아요.`, `Non-binding with an early answer — but ${en} restricts early applications to other private colleges.`]
          : [`구속력 없이 일찍 결과를 받는 방식이에요. 대신 ${ko}는 다른 학교의 구속력 있는 ED와 같이 낼 수 없어요.`, `Non-binding with an early answer — but ${en} doesn’t allow a binding ED application elsewhere at the same time.`]
        if (i > 0) notes.push(['위 순위 학교에 조기 지원이 없거나 공립대라서 여기에 쓸 수 있어요.', 'Possible here because your higher choices have no early plan or are public universities.'])
      }
    } else if (s.ea_offered) {
      const pub = isPublic(s.id)
      if (strictBy && pub !== true) {
        ({ plan, timing } = regular())
        const [bko, ben] = nm(strictBy)
        why = [`${bko}의 REA·SCEA 규칙상 다른 사립대 EA는 같이 낼 수 없어요. 그래서 여기는 RD예요.`, `${ben}’s REA/SCEA rules don’t allow EA at other private colleges, so apply here RD.`]
      } else {
        plan = 'ea'; timing = s.ea_timing ?? null
        if (pub !== true) privateEarly = true
        why = edBy
          ? ['구속력이 없어서 ED와 같이 낼 수 있어요. 결과도 일찍 나와요.', 'Non-binding, so it can go alongside ED — and you hear back early.']
          : ['구속력이 없고 결과를 일찍 받아요. 합격해도 5월 1일까지 고민할 수 있어요.', 'Non-binding with an early answer; if admitted you can decide until May 1.']
        if (strictBy) notes.push([`공립대라서 ${nm(strictBy)[0]}의 REA·SCEA와 같이 낼 수 있어요(구속력 없는 방식만).`, `As a public university it can be combined with ${nm(strictBy)[1]}’s REA/SCEA (non-binding plans only).`])
        if (edBy) notes.push([`${nm(edBy)[0]} ED에 합격하면 이 원서는 철회해요.`, `Withdraw this application if ${nm(edBy)[1]} admits you ED.`])
      }
    } else {
      ({ plan, timing } = regular())
      why = plan === 'rolling'
        ? ['마감일이 따로 없는 롤링이에요. 장학금·우선 마감이 있는지 확인하고 가을에 미리 내세요.', 'Rolling admission with no fixed deadline — check for scholarship/priority dates and apply in the fall.']
        : s.ed_offered
          ? ['이 학교의 조기 지원은 구속력 있는 ED뿐이라, 1순위가 아니면 RD로 내요.', 'This school’s only early option is binding ED, so unless it’s your first choice, apply RD.']
          : ['이 학교는 조기 지원이 없어서 정시(RD)로 내요.', 'No early plan here — apply Regular Decision.']
    }

    // 1순위가 아닌 학교의 ED — 권하지 않는 이유를 사실로 설명
    if (i > 0 && s.ed_offered && !edBy) {
      const [tko, ten] = nm(ranked[0])
      notes.push(strictBy || noEdBy
        ? [`ED가 있는 학교지만, ${nm((strictBy ?? noEdBy)!)[0]}의 조기 지원 규칙상 ED1은 같이 낼 수 없어요.`, `It offers ED, but ${nm((strictBy ?? noEdBy)!)[1]}’s early rules don’t allow an ED1 application alongside.`]
        : [`ED가 있는 학교예요. 다만 ED로 합격하면 꼭 가야 해서 1순위(${tko}) 결과를 기다릴 수 없게 돼요. 정말 여기가 더 좋을 때만 고려하세요.`, `It offers ED — but an ED admit is binding, so you couldn’t wait for your first choice (${ten}). Consider it only if you’d truly rather attend here.`])
    }
    rows.push({ school: s, rank: i + 1, plan, timing, why, notes, ed2Backup: false })
  })

  // ED2 예비 카드 — 1순위 조기 결과(12월)가 불합격·보류일 때만 쓸 수 있는 선택지
  const top = rows[0]
  if (top && top.plan && ['ed', 'rea', 'ea'].includes(top.plan)) {
    const cand = rows.slice(1).find((r) => r.school.ed2_offered)
    if (cand) {
      const [tko, ten] = nm(top.school)
      cand.ed2Backup = true
      const due = timingLabel(cand.school.ed2_timing) // 현재 언어로 표시됨
      cand.notes.push([`${tko}에서 불합격·보류되면, 여기를 ED2(${due ?? '1월'} 마감)로 바꿔 내는 선택지가 있어요. ED2도 합격하면 꼭 가야 해요.`, `If ${ten} denies or defers you, you could switch this one to ED2 (deadline ${due ?? 'January'}). ED2 is binding too.`])
      if (top.plan === 'ea') cand.notes.push([`${tko} EA 결과가 ED2 마감 전에 나오는지 날짜를 확인하세요.`, `Check that ${ten}’s EA decision arrives before the ED2 deadline.`])
    }
  }
  return rows
}
