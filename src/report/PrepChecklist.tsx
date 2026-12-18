import type { School } from '../lib/types'
import { timingLabel } from '../lib/academics'
import { loadEnglish, type EnglishReq } from '../browse/EnglishBlock'
import { loadSchoolReqs, type SchoolReq } from '../lib/schoolReqs'
import { loadUsData } from '../browse/UsStudentBlock'
import { t, getLang } from '../i18n'
import schData from '../data/scholarships.json'

// 학교별 원서 준비물 항목 — 이미 정리된 공식 데이터에서 자동 생성. 화면은 내 원서 → 지원의 학교별 '준비 체크리스트'가 그림.
// 체크 상태는 custom_tasks(title = 'prep:키')에 저장 (직접 추가한 항목과 접두어로 구분)
export const PREP_PREFIX = 'prep:'
export interface PrepItem { key: string; label: string; detail?: string | null; link?: { href: string; label: string; internal?: boolean } }
interface Sch { id: number; e: string; p: 'automatic' | 'application' | 'both' | null; dl: string | null }
const scholarships = new Map((schData as { schools: Sch[] }).schools.map((r) => [r.id, r]))

function roundsLine(s: School): string | null {
  const parts: string[] = []
  if (s.ed_offered) parts.push(`ED ${s.ed_timing ? timingLabel(s.ed_timing) : ''}`.trim())
  if (s.ed2_offered) parts.push(`ED II ${s.ed2_timing ? timingLabel(s.ed2_timing) : ''}`.trim())
  if (s.rea_offered) parts.push(`REA ${s.ea_timing ? timingLabel(s.ea_timing) : ''}`.trim())
  else if (s.ea_offered) parts.push(`EA ${s.ea_timing ? timingLabel(s.ea_timing) : ''}`.trim())
  if (s.rd_timing) parts.push(`RD ${timingLabel(s.rd_timing)}`)
  return parts.length ? parts.join(' · ') : null
}

export function prepItems(s: School, intl: boolean, eng: EnglishReq | undefined, req: SchoolReq | undefined, css: { css_intl: boolean; css_domestic: boolean } | undefined): PrepItem[] {
  const items: PrepItem[] = []
  const rounds = roundsLine(s)
  items.push({ key: 'apply', label: t('지원 라운드 정하고 원서 제출', 'Pick a round and submit the application'), detail: rounds ? t(`마감: ${rounds}`, `Deadlines: ${rounds}`) : null, link: s.deadlines_source_url ? { href: s.deadlines_source_url, label: t('공식 마감', 'Official deadlines') } : undefined })
  items.push({ key: 'essay', label: t('보충 에세이 확인·작성', 'Check and write supplemental essays'), detail: s.essay_req ?? t('공식 페이지에서 문항을 확인하세요', 'Check the prompts on the official page'), link: s.essay_source_url ? { href: s.essay_source_url, label: t('공식 문항', 'Official prompts') } : undefined })
  if (s.test_policy === 'test-required') items.push({ key: 'test', label: t('SAT·ACT 점수 제출 (필수)', 'Send SAT/ACT scores (required)') })
  else if (s.test_policy === 'test-optional') items.push({ key: 'test', label: t('SAT·ACT 제출 여부 결정 (선택 제출)', 'Decide whether to send SAT/ACT (optional)'), link: { href: '/targets?tab=sat', label: t('SAT 제출 판단 보기', 'See the SAT helper'), internal: true } })
  if (intl && eng && eng.requirement && eng.requirement !== 'not_required') {
    const mins = [eng.toefl_min && `TOEFL ${eng.toefl_min}`, eng.ielts_min && `IELTS ${eng.ielts_min}`, eng.duolingo_min && `Duolingo ${eng.duolingo_min}`].filter(Boolean).join(' · ')
    items.push({
      key: 'english',
      label: eng.requirement === 'optional' ? t('영어 시험 점수 제출 여부 결정 (선택)', 'Decide whether to send an English test (optional)') : t('영어 시험 점수 제출 또는 면제 확인', 'Send English test scores or confirm a waiver'),
      detail: [mins && t(`최소 ${mins}`, `Minimum ${mins}`), getLang() === 'ko' ? eng.waiver_conditions_ko : eng.waiver_conditions_en].filter(Boolean).join(' — ') || null,
      link: eng.source_url ? { href: eng.source_url, label: t('공식 기준', 'Official requirement') } : undefined,
    })
  }
  const iv = req?.interview
  if (iv && iv.offered && iv.offered !== 'not_offered' && iv.offered !== 'informational_only') {
    const label = iv.offered === 'required' ? t('인터뷰 (필수)', 'Interview (required)') : iv.offered === 'by_invitation' ? t('인터뷰 (학교가 초대하면)', 'Interview (by invitation)') : t('인터뷰 신청 여부 결정 (선택)', 'Decide on an interview (optional)')
    items.push({ key: 'interview', label, detail: getLang() === 'ko' ? iv.how_ko : iv.how_en, link: iv.source_url ? { href: iv.source_url, label: t('공식 안내', 'Official info') } : undefined })
  }
  if (s.portfolio_req) items.push({ key: 'portfolio', label: t('포트폴리오 준비·제출', 'Prepare and submit a portfolio'), detail: s.portfolio_req, link: s.portfolio_source_url ? { href: s.portfolio_source_url, label: t('공식 요건', 'Official requirements') } : undefined })
  const sc = scholarships.get(s.id)
  if (intl && sc?.e === 'yes' && (sc.p === 'application' || sc.p === 'both')) {
    items.push({ key: 'scholarship', label: t('장학금 별도 신청', 'Apply separately for scholarships'), detail: [sc.dl && t(`장학금 마감 ${sc.dl}`, `Scholarship deadline: ${sc.dl}`), s.merit_intl].filter(Boolean).join(' — ') || null, link: s.aid_source_url ? { href: s.aid_source_url, label: t('공식 장학금 안내', 'Official scholarship info') } : undefined })
  }
  if (intl ? css?.css_intl : css?.css_domestic) items.push({ key: 'css', label: t('CSS Profile 제출 (재정지원 신청 시)', 'Submit the CSS Profile (if applying for aid)') })
  if (!intl) items.push({ key: 'fafsa', label: t('FAFSA 제출 (재정지원 신청 시)', 'Submit the FAFSA (if applying for aid)') })
  return items
}

export interface PrepCtx { eng: Map<number, EnglishReq>; reqs: Map<number, SchoolReq>; css: Map<number, { css_intl: boolean; css_domestic: boolean }> }
// 준비물 항목을 만드는 데 쓰는 공식 자료(영어 시험 기준·인터뷰·CSS Profile)를 한 번에 불러옴
export async function loadPrepCtx(): Promise<PrepCtx> {
  const [eng, reqs, us] = await Promise.all([loadEnglish(), loadSchoolReqs(), loadUsData()])
  return { eng, reqs, css: new Map(us.schools.map((r) => [r.id, r])) }
}
