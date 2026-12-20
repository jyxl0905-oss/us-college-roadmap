import { CalendarClock, Hourglass } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import type { ProfileRow } from '../lib/profile'
import { gpaBandLabels } from '../onboarding/labels'
import { bestSat, type AppRecords, type TestKind, type TestScore } from './appData'
import { computeGpa } from './gpa'
import { currentGrade, pendingApCourses, plannedApCourses } from './apPending'

// 내 원서 대시보드의 숫자 칸 — 지금 GPA·시험 점수, 준비 중인 시험, 응시 예정일(D-day). 전부 내가 적은 기록에서 계산
const NAME: Record<TestKind, string> = { sat: 'SAT', act: 'ACT', toefl: 'TOEFL', ielts: 'IELTS', ap: 'AP' }
const today = () => new Date().toLocaleDateString('sv-SE')
const daysUntil = (d: string) => Math.round((new Date(`${d}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86400000)
const best = (tests: TestScore[], kind: TestKind) => tests.filter((x) => x.kind === kind && x.total !== null).sort((a, b) => Number(b.total) - Number(a.total))[0] ?? null

export default function DashboardStats({ rec, profile }: { rec: AppRecords; profile: ProfileRow }) {
  const gpa = computeGpa(rec.courses)
  const sat = bestSat(rec.tests)
  const act = best(rec.tests, 'act')
  const toefl = best(rec.tests, 'toefl')
  const ielts = best(rec.tests, 'ielts')
  const aps = rec.tests.filter((x) => x.kind === 'ap' && x.total !== null)
  const planned = rec.tests.filter((x) => x.total === null && x.taken_on !== null).sort((a, b) => (a.taken_on ?? '').localeCompare(b.taken_on ?? ''))
  const prep = [...new Set(rec.tests.filter((x) => x.total === null && x.taken_on === null && !x.subject).map((x) => x.kind))]
  const intl = profile.applicant_status !== 'domestic'
  // 지금 듣는 AP 과목 중 아직 시험 기록이 없는 것
  const apNow = pendingApCourses(rec.courses, rec.tests, currentGrade(profile, rec.courses)).filter((c) => c.current)
  // 독학으로 따로 추가한 AP 과목 (과목 이름만 있고 날짜·점수 없음)
  const apSelf = rec.tests.filter((x) => x.kind === 'ap' && x.total === null && x.taken_on === null && !!x.subject)
  // 앞으로 들을 예정인 AP 과목 (학업·시험 탭에서 다음 학년 이후로 적은 것)
  const apNext = plannedApCourses(profile, rec.courses, rec.tests)
  const apDoing = [apNow.length > 0 ? t(`듣는 중 ${apNow.length}`, `Taking ${apNow.length}`) : '', apSelf.length > 0 ? t(`독학 ${apSelf.length}`, `Self-study ${apSelf.length}`) : '', apNext.length > 0 ? t(`들을 예정 ${apNext.length}`, `Planned ${apNext.length}`) : ''].filter(Boolean).join(' · ')
  const apNames = [...apNow.map((c) => c.name), ...apSelf.map((x) => x.subject!), ...apNext.map((c) => c.name.trim())].map((n) => n.replace(/^AP\s+/i, ''))

  const tile = 'rounded-xl border-2 border-gray-200 bg-white px-3 py-3 text-left active:bg-gray-50'
  const label = 'text-xs font-medium text-gray-500'
  const big = 'mt-0.5 text-xl font-extrabold tabular-nums text-gray-900'
  const sub = 'mt-0.5 text-xs leading-snug text-gray-500'
  const none = 'mt-0.5 text-sm font-semibold text-gray-400'
  // 준비 중 표시 — 여러 시험을 한 칸에 묶은 곳에서는 어느 시험인지 이름을 붙임
  const prepChip = (kinds: TestKind[], named = true) => kinds.filter((k) => prep.includes(k)).map((k) => (
    <span key={k} data-prep-chip={k} className="ml-1 inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"><Hourglass size={9} strokeWidth={2.5} />{named ? `${NAME[k]} ` : ''}{t('준비 중', 'preparing')}</span>
  ))

  return (
    <div data-dashboard className="mt-4">
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => navigate('/app/education')} className={tile}>
          <p className={label}>GPA</p>
          {gpa ? (
            <>
              <p className={big}>{gpa.unweighted.toFixed(2)}</p>
              <p className={sub}>{t(`가중 ${gpa.weighted.toFixed(2)} · 성적 적은 ${gpa.gradedCredits}과목 기준`, `Weighted ${gpa.weighted.toFixed(2)} · from ${gpa.gradedCredits} graded courses`)}</p>
            </>
          ) : profile.gpa_band ? (
            <>
              <p className={big}>{gpaBandLabels[profile.gpa_band] ?? profile.gpa_band}</p>
              <p className={sub}>{t('내가 고른 구간 · 과목에 성적을 적으면 자동 계산', 'Self-reported band · enter grades to calculate')}</p>
            </>
          ) : (
            <>
              <p className={none}>{t('아직 없음', 'Not yet')}</p>
              <p className={sub}>{t('학업 탭에서 과목과 성적을 적으면 계산돼요', 'Enter courses and grades in Education')}</p>
            </>
          )}
        </button>

        <button onClick={() => navigate('/app/testing')} className={tile}>
          <p className={label}>SAT · ACT{prepChip(['sat', 'act'])}</p>
          {sat || act ? (
            <>
              <p className={big}>{sat ? sat.total : act!.total}{sat && act ? <span className="ml-1.5 text-sm font-bold text-gray-500">ACT {act.total}</span> : !sat ? <span className="ml-1 text-sm font-bold text-gray-500">ACT</span> : null}</p>
              <p className={sub}>{sat?.section_scores ? t(`영어 ${sat.section_scores.ebrw ?? '-'} · 수학 ${sat.section_scores.math ?? '-'}`, `EBRW ${sat.section_scores.ebrw ?? '-'} · Math ${sat.section_scores.math ?? '-'}`) : t('가장 높은 점수', 'Best score')}</p>
            </>
          ) : (
            <>
              <p className={none}>{prep.includes('sat') || prep.includes('act') ? t('준비 중', 'Preparing') : t('아직 없음', 'Not yet')}</p>
              <p className={sub}>{t('시험 탭에서 점수나 예정일을 적어요', 'Add a score or planned date in Testing')}</p>
            </>
          )}
        </button>

        {(intl || toefl || ielts) && (
          <button onClick={() => navigate('/app/testing')} className={tile}>
            <p className={label}>{t('영어 시험', 'English test')}{prepChip(['toefl', 'ielts'])}</p>
            {toefl || ielts ? (
              <>
                <p className={big}>{toefl ? toefl.total : ielts!.total}<span className="ml-1 text-sm font-bold text-gray-500">{toefl ? 'TOEFL' : 'IELTS'}</span></p>
                <p className={sub}>{toefl && ielts ? `IELTS ${ielts.total}` : t('가장 높은 점수', 'Best score')}</p>
              </>
            ) : (
              <>
                <p className={none}>{prep.includes('toefl') || prep.includes('ielts') ? t('준비 중', 'Preparing') : profile.toefl_status === 'exempt' ? t('면제 대상일 수 있음', 'May be exempt') : t('아직 없음', 'Not yet')}</p>
                <p className={sub}>TOEFL · IELTS</p>
              </>
            )}
          </button>
        )}

        <button onClick={() => navigate('/app/testing')} className={tile}>
          <p className={label}>AP{prepChip(['ap'], false)}</p>
          {aps.length > 0 ? (
            <>
              <p className={big}>{t(`${aps.length}과목`, `${aps.length} exam${aps.length === 1 ? '' : 's'}`)}</p>
              <p className={sub}>{t(`점수 ${aps.map((x) => x.total).sort((a, b) => Number(b) - Number(a)).join(' · ')}`, `Scores ${aps.map((x) => x.total).sort((a, b) => Number(b) - Number(a)).join(' · ')}`)}{apDoing ? ` · ${apDoing}` : ''}</p>
            </>
          ) : (
            <>
              <p className={none}>{apDoing || (prep.includes('ap') ? t('준비 중', 'Preparing') : t('아직 없음', 'Not yet'))}</p>
              <p data-ap-now className={sub}>{apNames.length > 0 ? apNames.slice(0, 3).join(' · ') + (apNames.length > 3 ? t(` 외 ${apNames.length - 3}`, ` +${apNames.length - 3}`) : '') : t('AP 시험 점수', 'AP exam scores')}</p>
            </>
          )}
        </button>
      </div>

      {/* 시험 일정 — 응시 예정일 D-day */}
      {planned.length > 0 && (
        <button onClick={() => navigate('/app/testing')} className="mt-2 w-full rounded-xl border-2 border-blue-200 bg-blue-50/60 px-3 py-3 text-left active:bg-blue-50">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-800"><CalendarClock size={13} strokeWidth={2} />{t('다가오는 시험', 'Upcoming tests')}</p>
          <div className="mt-1.5 flex flex-col gap-1">
            {planned.slice(0, 4).map((x) => {
              const d = daysUntil(x.taken_on!)
              return (
                <p key={x.id} data-dday={x.id} className="flex items-center gap-2 text-sm text-gray-800">
                  <span className={`w-14 shrink-0 rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold tabular-nums ${d < 0 ? 'bg-amber-200 text-amber-900' : d <= 14 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{d > 0 ? `D-${d}` : d === 0 ? 'D-Day' : t('지남', 'Past')}</span>
                  <span className="font-semibold">{NAME[x.kind]}{x.kind === 'ap' && x.subject ? ` ${x.subject}` : ''}</span>
                  <span className="ml-auto text-xs tabular-nums text-gray-500">{x.taken_on}{d < 0 ? t(' · 점수 입력', ' · add score') : ''}</span>
                </p>
              )
            })}
          </div>
        </button>
      )}
      <p className="mt-1.5 text-xs leading-relaxed text-gray-500">{t('GPA는 적어 둔 성적으로 계산한 참고 값이에요(학교 공식 GPA와 다를 수 있어요).', 'GPA is an estimate from the grades you entered and may differ from your school’s official GPA.')}</p>
    </div>
  )
}
