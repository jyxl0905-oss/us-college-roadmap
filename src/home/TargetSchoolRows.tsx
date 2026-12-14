import { Target, Search, Sparkles } from 'lucide-react'
import type { School } from '../lib/types'
import type { ProfileRow } from '../lib/profile'
import { navigate, slugify } from '../lib/router'
import { t } from '../i18n'
import SchoolLogo from '../browse/SchoolLogo'
import { tierLabels } from '../onboarding/labels'

// 대시보드의 목표 학교 — 학교마다 한 줄(합격률·SAT 중간 50%·내 SAT 위치·정한 지원 방식). 숫자는 전부 DB의 공식 값, 합격 가능성 표현 없음
const SHOW = 6
const SHOW_CARD = 5 // 원서 준비도 옆 칸에서는 한 줄 덜 보여 높이를 맞춤

interface Props {
  schools: School[]
  profile: ProfileRow
  mySat: number | null // 내가 적은 가장 높은 SAT (없으면 고른 구간의 가운데 값)
  satExact: boolean // 실제 점수인지(구간 대표값이면 false)
  rounds: Record<number, string> // school_id → 'ED' 같은 지원 방식 이름
  className?: string
  card?: boolean // 원서 준비도 옆에 놓일 때: 제목·목록·안내문을 한 칸(카드) 안에 담아 옆 칸과 위아래 선을 맞춤
}

export default function TargetSchoolRows({ schools, profile, mySat, satExact, rounds, className = 'mt-6', card = false }: Props) {
  const domestic = profile.applicant_status === 'domestic'
  const tierMode = profile.target_mode === 'tier' && profile.target_tier !== null
  const max = card ? SHOW_CARD : SHOW
  const shown = schools.slice(0, max)

  const bar = (pct: number) => (
    <span className="relative block h-1.5 rounded-full bg-gray-100">
      <span className="absolute inset-y-0 left-[25%] right-[25%] rounded-full bg-blue-200" />
      <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-blue-600 shadow" style={{ left: `${Math.round(25 + pct * 50)}%` }} />
    </span>
  )
  const satLabel = (pos: string | null) => <>{t('내 SAT', 'My SAT')} {satExact ? mySat : `≈${mySat}`} · {pos}</>

  return (
    <section data-dash-targets className={card ? `flex flex-col overflow-hidden rounded-2xl border-2 border-gray-200 bg-white ${className}` : className}>
      <div className={`flex items-baseline justify-between gap-2 ${card ? 'px-4 pt-4' : ''}`}>
        <h2 className="flex items-center gap-1.5 font-semibold text-gray-900"><Target size={17} strokeWidth={2} />{t('목표 학교', 'Target schools')}{schools.length > 0 && !tierMode && <span className="text-sm font-medium text-gray-400">{schools.length}</span>}</h2>
        {schools.length > 0 && <button onClick={() => navigate('/targets')} className="text-sm font-medium text-blue-600">{t('전체 보기 →', 'See all →')}</button>}
      </div>
      {tierMode && schools.length > 0 && (
        <p className={`mt-1 text-xs text-gray-500 ${card ? 'px-4' : ''}`}>{t(`${tierLabels[profile.target_tier!]} 목표 — 이 순위대 학교 예시예요. 학교를 직접 고르면 내 목록으로 바뀌어요.`, `${tierLabels[profile.target_tier!]} goal — sample schools in this range. Pick schools to make your own list.`)}</p>
      )}

      {schools.length === 0 ? (
        <div className={card ? 'my-auto px-5 py-6 text-center' : 'mt-3 rounded-2xl border-2 border-dashed border-gray-300 bg-white px-5 py-6 text-center'}>
          <p className="text-sm text-gray-500">{t('아직 목표 학교가 없어요. 학교를 담으면 합격률과 SAT 범위가 여기에 보여요.', 'No target schools yet. Add some to see admit rates and SAT ranges here.')}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button onClick={() => navigate('/schools')} className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white active:bg-blue-700"><Search size={14} strokeWidth={2} />{t('학교 둘러보고 담기', 'Browse and add')}</button>
            <button onClick={() => navigate('/targets')} className="inline-flex items-center gap-1 rounded-xl border-2 border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 active:bg-gray-50"><Sparkles size={14} strokeWidth={2} />{t('AI 학교 추천', 'AI suggestions')}</button>
          </div>
        </div>
      ) : (
        <div className={card ? 'mt-3 border-t border-gray-100' : 'mt-3 overflow-hidden rounded-2xl border-2 border-gray-200 bg-white'}>
          {shown.map((s, i) => {
            const hasRange = s.sat_mid50_low !== null && s.sat_mid50_high !== null && s.sat_mid50_high > s.sat_mid50_low
            const testFree = s.test_policy === 'test-free'
            const rate = domestic && s.overall_accept_rate != null ? { label: t('합격률', 'Admit rate'), v: s.overall_accept_rate }
              : s.intl_accept_rate !== null ? { label: t('국제학생 합격률', 'Intl. admit rate'), v: s.intl_accept_rate }
              : s.overall_accept_rate != null ? { label: t('합격률', 'Admit rate'), v: s.overall_accept_rate } : null
            // 막대 가운데 절반이 중간 50% 범위 — 범위 밖 점수는 범위 바깥쪽에 점을 찍음
            const pct = mySat !== null && hasRange && !testFree ? Math.max(-0.44, Math.min(1.44, (mySat - s.sat_mid50_low!) / (s.sat_mid50_high! - s.sat_mid50_low!))) : null
            const pos = mySat === null || !hasRange || testFree ? null
              : mySat < s.sat_mid50_low! ? t('범위 아래', 'below range') : mySat > s.sat_mid50_high! ? t('범위 위', 'above range') : t('범위 안', 'within range')
            return (
              <button key={s.id} data-dash-school={s.id} onClick={() => navigate(`/schools/${slugify(s.name)}`)} className={`block w-full px-4 py-3 text-left active:bg-gray-50 ${card ? 'lg:py-2.5' : ''} ${i > 0 ? 'border-t border-gray-100' : ''}`}>
                <div className="flex items-center gap-3">
                  <SchoolLogo schoolId={s.id} name={s.name} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-gray-900">{s.name}</span>
                    <span className="mt-0.5 block text-xs text-gray-500">
                      {rate ? <>{rate.label} <strong className="font-semibold text-gray-800">{rate.v}%</strong></> : t('합격률 공개 자료 없음', 'No published admit rate')}
                      {testFree ? <> · {t('SAT 반영 안 함', 'Test-free')}</> : hasRange && <> · SAT <strong className="font-semibold text-gray-800">{s.sat_mid50_low}–{s.sat_mid50_high}</strong></>}
                    </span>
                  </span>
                  {rounds[s.id] && <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">{rounds[s.id]}</span>}
                  {/* 넓은 칸에서는 내 SAT 자리를 같은 줄 오른쪽에 — 줄 높이를 낮춤 */}
                  {card && pct !== null && (
                    <span className="hidden w-40 shrink-0 lg:block">
                      {bar(pct)}
                      <span className="mt-2 block text-right text-[11px] font-medium text-gray-600">{satLabel(pos)}</span>
                    </span>
                  )}
                </div>
                {pct !== null && (
                  <div className={`mt-2 flex items-center gap-2 pl-11 ${card ? 'lg:hidden' : ''}`}>
                    <div className="flex-1">{bar(pct)}</div>
                    <span className="shrink-0 text-[11px] font-medium text-gray-600">{satLabel(pos)}</span>
                  </div>
                )}
              </button>
            )
          })}
          {schools.length > max && (
            <button onClick={() => navigate('/targets')} className="block w-full border-t border-gray-100 px-4 py-2.5 text-center text-sm font-medium text-blue-600 active:bg-gray-50">
              {t(`${schools.length - max}곳 더 보기`, `${schools.length - max} more`)}
            </button>
          )}
        </div>
      )}
      {schools.length > 0 && (
        <p className={`text-[11px] leading-relaxed text-gray-400 ${card ? 'mt-auto border-t border-gray-100 px-4 py-3' : 'mt-1.5'}`}>
          {t('SAT 범위는 합격자 가운데 50%의 점수(공식 자료)예요. 막대의 점은 그 범위에서 내 점수가 있는 자리이고, 합격 가능성을 뜻하지 않아요.', 'The SAT range is the middle 50% of admitted students (official data). The dot shows where your score sits on it — it is not a prediction of admission.')}
          {mySat === null && <> {t('SAT 점수를 적으면 내 위치가 보여요.', 'Add an SAT score to see your position.')}</>}
        </p>
      )}
    </section>
  )
}
