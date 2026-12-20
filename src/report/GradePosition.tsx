import { useEffect, useMemo, useState } from 'react'
import { BarChart3, Plus, Check, ChevronDown } from 'lucide-react'
import { t, getLang } from '../i18n'
import { navigate, slugify } from '../lib/router'
import { saveProfile, type ProfileRow } from '../lib/profile'
import type { School } from '../lib/types'
import { loadSchools } from '../lib/schoolsCache'
import { isDemoUser } from '../demo/demoData'
import { profileBus } from '../assistant/profileBus'
import { bestSat, loadAppRecords } from '../app/appData'
import { computeGpa } from '../app/gpa'
import SchoolLogo from '../browse/SchoolLogo'

// 성적으로만 본 내 위치 — AI 없이 GPA(UW)·SAT 숫자만으로 학교를 나눠 보여 주는 규칙 기반 목록.
// 내 SAT가 학교가 공개한 중간 50% 범위(Common Data Set)의 위·안·아래 중 어디인지만 사실로 보여 주고, 합격 가능성은 말하지 않음.
// SAT가 없으면 UW GPA를 학교가 발표한 신입생 평균 GPA(4.0 만점으로 발표한 학교만)와 비교.
type Group = 'within' | 'below' | 'above'
const SHOW = 4 // 묶음마다 처음 보여 주는 학교 수

const num = (s: string, min: number, max: number): number | null => {
  const v = Number(s)
  return s.trim() !== '' && Number.isFinite(v) && v >= min && v <= max ? v : null
}
const rankOf = (s: School) => s.usnews_rank ?? (s.lac_rank != null ? 1000 + s.lac_rank : 9999)

export default function GradePosition({ userId, profile, className = '' }: { userId: string; profile: ProfileRow; className?: string }) {
  const [schools, setSchools] = useState<School[]>([])
  const [gpaText, setGpaText] = useState('')
  const [satText, setSatText] = useState('')
  const [fromRecord, setFromRecord] = useState({ gpa: false, sat: false })
  const [more, setMore] = useState<Record<Group, boolean>>({ within: false, below: false, above: false })
  const [adding, setAdding] = useState<number | null>(null)
  // 접기 — 고른 상태를 이 브라우저에 기억
  // 폰에서는 목록이 길어 목표 학교가 한참 아래로 밀리므로, 고른 적이 없으면 접어 둔 채로 시작
  const [open, setOpen] = useState(() => { try { const v = localStorage.getItem('grade_pos_open'); return v === null ? window.matchMedia('(min-width: 768px)').matches : v !== '0' } catch { return true } })
  const toggle = () => setOpen((v) => { try { localStorage.setItem('grade_pos_open', v ? '0' : '1') } catch { /* 저장 못 해도 접기는 됨 */ } return !v })
  const demo = isDemoUser(userId)

  useEffect(() => {
    let off = false
    loadSchools().then((s) => { if (!off) setSchools(s) }, () => { /* 학교 표를 못 읽으면 목록만 비어 있음 */ })
    // 내 원서에 적어 둔 성적·SAT를 처음 값으로 — 여기서 바꿔 봐도 저장되지 않음
    loadAppRecords(userId).then((r) => {
      if (off) return
      const g = computeGpa(r.courses)
      const s = bestSat(r.tests)
      if (g) setGpaText(g.unweighted.toFixed(2))
      if (s?.total != null) setSatText(String(s.total))
      setFromRecord({ gpa: !!g, sat: s?.total != null })
    }).catch(() => { /* 기록을 못 읽으면 직접 적어서 볼 수 있음 */ })
    return () => { off = true }
  }, [userId])

  const gpa = num(gpaText, 0, 4)
  const sat = num(satText, 400, 1600)
  const intl = profile.applicant_status !== 'domestic'
  const targets = profile.target_mode === 'schools' ? profile.target_school_ids : []
  const mode: 'sat' | 'gpa' | null = sat != null ? 'sat' : gpa != null ? 'gpa' : null

  const groups = useMemo(() => {
    const out: Record<Group, School[]> = { within: [], below: [], above: [] }
    // 미술·디자인 전문학교(포트폴리오 중심)와 시험을 아예 안 보는 학교는 점수로 나누지 않음
    const pool = schools.filter((s) => s.kind !== 'art')
    if (mode === 'sat' && sat != null) {
      for (const s of pool) {
        if (s.test_policy === 'test-free' || s.sat_mid50_low == null || s.sat_mid50_high == null) continue
        out[sat < s.sat_mid50_low ? 'below' : sat > s.sat_mid50_high ? 'above' : 'within'].push(s)
      }
      out.within.sort((a, b) => rankOf(a) - rankOf(b))
      out.below.sort((a, b) => a.sat_mid50_low! - b.sat_mid50_low! || rankOf(a) - rankOf(b)) // 내 점수와 가까운 학교부터
      out.above.sort((a, b) => b.sat_mid50_high! - a.sat_mid50_high! || rankOf(a) - rankOf(b))
    } else if (mode === 'gpa' && gpa != null) {
      for (const s of pool) {
        if (s.avg_gpa == null || s.avg_gpa_scale !== '4.0 scale') continue
        out[gpa < s.avg_gpa ? 'below' : 'above'].push(s)
      }
      out.below.sort((a, b) => a.avg_gpa! - b.avg_gpa! || rankOf(a) - rankOf(b))
      out.above.sort((a, b) => b.avg_gpa! - a.avg_gpa! || rankOf(a) - rankOf(b))
    }
    return out
  }, [schools, mode, sat, gpa])
  const total = groups.within.length + groups.below.length + groups.above.length

  const addTarget = async (id: number) => {
    if (adding !== null || targets.includes(id) || demo) return
    setAdding(id)
    const patch = { target_mode: 'schools' as const, target_tier: null, target_school_ids: [...targets, id] }
    try { await saveProfile(userId, { ...profile, ...patch }); profileBus.patch(patch) }
    catch { alert(t('저장에 실패했어요. 네트워크를 확인하고 다시 시도해주세요.', 'Could not save. Check your connection and try again.')) }
    finally { setAdding(null) }
  }

  const title: Record<Group, string> = mode === 'gpa'
    ? { within: '', below: t('신입생 평균 GPA가 내 UW보다 높은 학교', 'Schools whose average GPA is above my UW'), above: t('신입생 평균 GPA가 내 UW와 같거나 낮은 학교', 'Schools whose average GPA is at or below my UW') }
    : { within: t('내 SAT가 범위 안인 학교', 'My SAT is within the range'), below: t('내 SAT가 범위 아래인 학교', 'My SAT is below the range'), above: t('내 SAT가 범위 위인 학교', 'My SAT is above the range') }
  const hint: Record<Group, string> = mode === 'gpa'
    ? { within: '', below: t('평균이 내 GPA와 가까운 학교부터', 'Closest averages first'), above: t('평균이 내 GPA와 가까운 학교부터', 'Closest averages first') }
    : { within: t('순위 순', 'By rank'), below: t('내 점수와 가까운 학교부터', 'Closest to my score first'), above: t('내 점수와 가까운 학교부터', 'Closest to my score first') }
  const tone: Record<Group, string> = { within: 'bg-blue-50 text-blue-800', below: 'bg-amber-50 text-amber-800', above: 'bg-green-50 text-green-800' }

  const row = (s: School) => {
    const rate = intl && s.intl_accept_rate != null ? t(`국제학생 합격률 ${s.intl_accept_rate}%`, `Intl. admit rate ${s.intl_accept_rate}%`) : s.overall_accept_rate != null ? t(`합격률 ${s.overall_accept_rate}%`, `Admit rate ${s.overall_accept_rate}%`) : null
    const rank = s.usnews_rank && !s.lac_rank ? `US News #${s.usnews_rank}` : s.lac_rank ? `LAC #${s.lac_rank}` : null
    const range = s.sat_mid50_low != null && s.sat_mid50_high != null && s.test_policy !== 'test-free' ? `SAT ${s.sat_mid50_low}–${s.sat_mid50_high}` : null
    const avg = s.avg_gpa == null ? null
      : s.avg_gpa_scale === '4.0 scale' ? t(`평균 GPA ${s.avg_gpa}`, `Avg GPA ${s.avg_gpa}`)
      : s.avg_gpa_scale === 'weighted' ? t(`평균 GPA ${s.avg_gpa} (가중치 포함 · UW와 비교 불가)`, `Avg GPA ${s.avg_gpa} (weighted — not comparable to UW)`) : null
    const mine = targets.includes(s.id)
    return (
      <div key={s.id} data-grade-row={s.id} className="flex items-center gap-2.5 border-t border-gray-100 py-2.5 first:border-t-0">
        <SchoolLogo schoolId={s.id} name={s.name} size={26} />
        <button onClick={() => navigate(`/schools/${slugify(s.name)}`)} className="min-w-0 flex-1 text-left">
          <span className="block truncate text-sm font-semibold text-gray-900 underline decoration-gray-300 underline-offset-2">{getLang() === 'ko' ? s.name_ko ?? s.name : s.name}</span>
          <span className="block text-xs leading-snug text-gray-500">{[rank, range, avg, rate].filter(Boolean).join(' · ')}</span>
        </button>
        {!demo && (
          <button onClick={() => void addTarget(s.id)} disabled={mine || adding !== null} aria-label={mine ? t('목표에 담았어요', 'In my targets') : t('목표에 담기', 'Add to targets')}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold ${mine ? 'bg-green-50 text-green-700' : 'bg-gray-900 text-white disabled:opacity-50'}`}>
            {mine ? <Check size={13} strokeWidth={2.5} /> : <Plus size={13} strokeWidth={2.5} />}{mine ? t('담음', 'Added') : t('담기', 'Add')}
          </button>
        )}
      </div>
    )
  }

  const box = 'mt-1 w-full rounded-lg border-2 border-gray-200 bg-white px-3 py-2 text-base font-semibold tabular-nums text-gray-900 focus:border-blue-600 focus:outline-none'
  return (
    <div data-grade-position className={`rounded-2xl border-2 border-gray-200 bg-white px-4 py-4 ${className}`}>
      <button data-grade-toggle onClick={toggle} aria-expanded={open} className="flex w-full items-center gap-1.5 text-left font-semibold text-gray-900">
        <BarChart3 size={17} strokeWidth={2} className="shrink-0 text-blue-600" /><span className="min-w-0 flex-1">{t('성적으로만 본 내 위치', 'Where my numbers sit')}</span>
        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-gray-500">{open ? t('접기', 'Hide') : t('펼치기', 'Show')}<ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} /></span>
      </button>
      {!open && <p data-grade-collapsed className="mt-1 text-xs leading-relaxed text-gray-500">{mode === null || total === 0 ? t('GPA와 SAT 숫자만으로 보는 학교 목록이에요.', 'A school list from GPA and SAT only.') : mode === 'sat' ? t(`SAT ${sat}점 — 범위 위 ${groups.above.length}곳 · 범위 안 ${groups.within.length}곳 · 범위 아래 ${groups.below.length}곳`, `SAT ${sat} — above at ${groups.above.length}, within at ${groups.within.length}, below at ${groups.below.length}`) : t(`UW GPA ${gpa} — 평균 이상 ${groups.above.length}곳 · 평균 아래 ${groups.below.length}곳`, `UW GPA ${gpa} — at or above at ${groups.above.length}, below at ${groups.below.length}`)}</p>}
      {open && <>
      <p className="mt-1 text-sm leading-relaxed text-gray-600">{t('GPA와 SAT 숫자만으로 대충 보는 목록이에요. AI를 쓰지 않고, 학교가 공개한 숫자와 비교만 해요.', 'A rough list from GPA and SAT only. No AI — just a comparison with numbers the schools publish.')}</p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-xs font-medium text-gray-600">{t('UW GPA (4.0 만점)', 'UW GPA (4.0 scale)')}</span>
          <input data-grade-input="gpa" inputMode="decimal" value={gpaText} onChange={(e) => setGpaText(e.target.value.replace(/[^0-9.]/g, '').slice(0, 4))} placeholder="3.80" className={box} />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-gray-600">{t('SAT 총점', 'SAT total')}</span>
          <input data-grade-input="sat" inputMode="numeric" value={satText} onChange={(e) => setSatText(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} placeholder="1400" className={box} />
        </label>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-gray-500">
        {fromRecord.gpa || fromRecord.sat ? t('내 원서에 적어 둔 기록에서 가져왔어요. 숫자를 바꿔서 볼 수 있고, 여기서 바꾼 값은 저장되지 않아요.', 'Filled from your records. Change the numbers to explore — nothing here is saved.') : t('숫자를 적으면 바로 나와요. 여기 적은 값은 저장되지 않아요.', 'Type your numbers to see the list. Nothing here is saved.')}
      </p>

      <div data-uw-note className="mt-3 rounded-xl bg-blue-50 px-3.5 py-3 text-sm leading-relaxed text-blue-950">
        <p className="font-semibold">{t('GPA는 UW(가중치 없는 4.0 만점)로 보세요', 'Use your UW (unweighted, 4.0-scale) GPA')}</p>
        <p className="mt-1 text-[13px]">{t('W(가중치) GPA는 AP·Honors에 점수를 얼마나 더 주는지가 고등학교마다 달라서, 다른 학교 학생과 그대로 비교할 수 없어요. 그래서 많은 대학이 성적표의 과목별 성적으로 GPA를 자기 기준에 맞춰 다시 계산해요. 어려운 과목을 들었는지는 GPA 숫자가 아니라 과목 목록에서 따로 봐요.', 'Weighted GPAs add different bonuses for AP and Honors at every high school, so they can’t be compared across schools. That’s why many colleges recalculate GPA their own way from the grades on your transcript. Course rigor is judged separately, from your course list — not from the GPA number.')}</p>
      </div>

      {mode === null ? (
        <p data-grade-empty className="mt-3 rounded-xl bg-gray-50 px-3 py-3 text-sm text-gray-600">{t('위에 UW GPA나 SAT 점수를 적으면 학교 목록이 나와요.', 'Enter a UW GPA or SAT score above to see the list.')}</p>
      ) : total === 0 ? (
        <p className="mt-3 text-sm text-gray-400">{t('학교 자료를 불러오는 중이에요…', 'Loading school data…')}</p>
      ) : (
        <>
          <p data-grade-summary className="mt-3 text-sm font-medium text-gray-800">
            {mode === 'sat'
              ? t(`SAT ${sat}점 — 범위를 공개한 학교 ${total}곳 중 범위 위 ${groups.above.length}곳 · 범위 안 ${groups.within.length}곳 · 범위 아래 ${groups.below.length}곳`, `SAT ${sat} — of ${total} schools that publish a range: above at ${groups.above.length}, within at ${groups.within.length}, below at ${groups.below.length}`)
              : t(`UW GPA ${gpa} — 평균 GPA를 4.0 만점으로 발표한 학교 ${total}곳 중 평균 이상 ${groups.above.length}곳 · 평균 아래 ${groups.below.length}곳`, `UW GPA ${gpa} — of ${total} schools reporting a 4.0-scale average: at or above at ${groups.above.length}, below at ${groups.below.length}`)}
          </p>
          {mode === 'gpa' && <p className="mt-1 text-xs text-gray-500">{t('SAT 점수도 적으면 학교별 SAT 범위와 비교해서 보여 줘요.', 'Add an SAT score to compare against each school’s SAT range too.')}</p>}
          {(mode === 'sat' ? (['within', 'below', 'above'] as Group[]) : (['above', 'below'] as Group[])).map((g) => {
            const list = groups[g]
            if (list.length === 0) return null
            const shown = more[g] ? list : list.slice(0, SHOW)
            return (
              <div key={g} data-grade-group={g} className="mt-3">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone[g]}`}>{title[g]} · {t(`${list.length}곳`, `${list.length}`)}</span>
                  <span className="text-xs text-gray-500">{hint[g]}</span>
                </p>
                <div className="mt-1">{shown.map(row)}</div>
                {list.length > SHOW && (
                  <button onClick={() => setMore((m) => ({ ...m, [g]: !m[g] }))} aria-expanded={more[g]} className="mt-1 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-blue-700 active:bg-blue-50">
                    {more[g] ? t('접기', 'Show less') : t(`${list.length - SHOW}곳 더 보기`, `Show ${list.length - SHOW} more`)}<ChevronDown size={16} className={`transition-transform ${more[g] ? 'rotate-180' : ''}`} />
                  </button>
                )}
              </div>
            )
          })}
        </>
      )}

      <p className="mt-3 text-xs leading-relaxed text-gray-500">
        {t('숫자의 위치만 보여 주는 참고용 목록이에요. 합격 가능성을 뜻하지 않아요 — 합격률이 낮은 학교는 점수가 범위 안이어도 떨어지는 지원자가 훨씬 많고, 학교는 과목 난이도·활동·에세이·추천서를 함께 봐요. SAT 범위는 등록한 신입생의 중간 50%(Common Data Set), 평균 GPA는 학교가 발표한 값이에요. 숫자를 공개하지 않은 학교, 시험을 안 보는 학교, 미술·디자인 전문학교는 빠져 있어요.', 'A reference list showing only where your numbers sit. It says nothing about admission chances — at low-admit-rate schools far more applicants are denied than admitted even within the range, and schools also weigh course rigor, activities, essays and recommendations. SAT ranges are the middle 50% of enrolled first-years (Common Data Set); average GPAs are as published by each school. Schools that publish no numbers, test-free schools and art & design schools are left out.')}
      </p>
      </>}
    </div>
  )
}
