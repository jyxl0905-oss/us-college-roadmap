import { useLayoutEffect, useRef, useState } from 'react'
import { Target, Search, Sparkles, ChevronDown } from 'lucide-react'
import type { School } from '../lib/types'
import type { ProfileRow } from '../lib/profile'
import { navigate, slugify } from '../lib/router'
import { t } from '../i18n'
import SchoolLogo from '../browse/SchoolLogo'
import { tierLabels } from '../onboarding/labels'

// 대시보드의 목표 학교 — 한 칸 안에 학교마다 두 줄(이름 / SAT 중간 50%와 내 점수 자리) + 오른쪽에 합격률. 숫자는 전부 DB의 공식 값, 합격 가능성 표현 없음
const SHOW = 5 // 더 있으면 아래 '나머지 N곳 더 보기'로 그 자리에서 펼침 (고른 상태를 이 브라우저에 기억)
const KEY = 'dash_targets_all'

interface Props {
  schools: School[]
  profile: ProfileRow
  mySat: number | null // 내가 적은 가장 높은 SAT (없으면 고른 구간의 가운데 값)
  satExact: boolean // 실제 점수인지(구간 대표값이면 false)
  rounds: Record<number, string> // school_id → 'ED' 같은 지원 방식 이름
  className?: string
  onToggle?: (open: boolean, height?: number) => void // 펼치거나 접기 직전에 알림 + 그때의 칸 높이 (대시보드가 옆 칸 높이를 그대로 두는 데 씀)
}

export default function TargetSchoolRows({ schools, profile, mySat, satExact, rounds, className = '', onToggle }: Props) {
  const domestic = profile.applicant_status === 'domestic'
  const tierMode = profile.target_mode === 'tier' && profile.target_tier !== null
  const [all, setAll] = useState(false)
  const box = useRef<HTMLElement>(null)
  const extra = schools.length - SHOW
  // 지난번에 펼쳐 뒀으면 다시 펼침 — 접힌 높이를 먼저 잰 뒤에 펼쳐야 옆 칸이 같이 늘어나지 않음
  useLayoutEffect(() => {
    let saved = false
    try { saved = localStorage.getItem(KEY) === '1' } catch { /* 저장소를 못 쓰면 접힌 채로 */ }
    if (saved && extra > 0) { onToggle?.(true, box.current?.offsetHeight); setAll(true) }
  }, [extra > 0]) // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = () => { onToggle?.(!all, all ? undefined : box.current?.offsetHeight); try { localStorage.setItem(KEY, all ? '0' : '1') } catch { /* 기억 못 해도 펼치기는 됨 */ } setAll(!all) }
  const shown = all ? schools : schools.slice(0, SHOW)
  const satText = mySat === null ? null : satExact ? String(mySat) : `≈${mySat}`

  return (
    <section ref={box} data-dash-targets className={`flex flex-col overflow-hidden rounded-2xl border-2 border-gray-200 bg-white ${className}`}>
      <div className="flex items-baseline justify-between gap-2 px-4 pt-4">
        <h2 className="flex items-center gap-1.5 font-semibold text-gray-900"><Target size={17} strokeWidth={2} />{t('목표 학교', 'Target schools')}{schools.length > 0 && !tierMode && <span className="text-sm font-medium text-gray-400">{schools.length}</span>}</h2>
        {schools.length > 0 && <button onClick={() => navigate('/targets')} className="text-sm font-medium text-blue-600">{t('전체 보기 →', 'See all →')}</button>}
      </div>
      {tierMode && schools.length > 0 && (
        <p className="mt-1 px-4 text-xs text-gray-500">{t(`${tierLabels[profile.target_tier!]} 목표 — 이 순위대 학교 예시예요. 학교를 직접 고르면 내 목록으로 바뀌어요.`, `${tierLabels[profile.target_tier!]} goal — sample schools in this range. Pick schools to make your own list.`)}</p>
      )}

      {schools.length === 0 ? (
        <div className="my-auto px-5 py-6 text-center">
          <p className="text-sm text-gray-500">{t('아직 목표 학교가 없어요. 학교를 담으면 합격률과 SAT 범위가 여기에 보여요.', 'No target schools yet. Add some to see admit rates and SAT ranges here.')}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button onClick={() => navigate('/schools')} className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white active:bg-blue-700"><Search size={14} strokeWidth={2} />{t('학교 둘러보고 담기', 'Browse and add')}</button>
            <button onClick={() => navigate('/targets')} className="inline-flex items-center gap-1 rounded-xl border-2 border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 active:bg-gray-50"><Sparkles size={14} strokeWidth={2} />{t('AI 학교 추천', 'AI suggestions')}</button>
          </div>
        </div>
      ) : (
        <div className="mt-3 border-t border-gray-100">
          {shown.map((s, i) => {
            const hasRange = s.sat_mid50_low !== null && s.sat_mid50_high !== null && s.sat_mid50_high > s.sat_mid50_low
            const testFree = s.test_policy === 'test-free'
            const rate = domestic && s.overall_accept_rate != null ? { label: t('합격률', 'Admit rate'), v: s.overall_accept_rate }
              : s.intl_accept_rate !== null ? { label: t('국제 합격률', 'Intl. rate'), v: s.intl_accept_rate }
              : s.overall_accept_rate != null ? { label: t('합격률', 'Admit rate'), v: s.overall_accept_rate } : null
            const pos = mySat === null || !hasRange || testFree ? null
              : mySat < s.sat_mid50_low! ? t('범위 아래', 'below range') : mySat > s.sat_mid50_high! ? t('범위 위', 'above range') : t('범위 안', 'within range')
            return (
              <button key={s.id} data-dash-school={s.id} onClick={() => navigate(`/schools/${slugify(s.name)}`)} className={`flex w-full items-center gap-3 px-4 py-1.5 text-left active:bg-gray-50 ${i > 0 ? 'border-t border-gray-100' : ''}`}>
                <SchoolLogo schoolId={s.id} name={s.name} size={28} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-gray-900">{s.name}</span>
                    {rounds[s.id] && <span className="shrink-0 rounded-full bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">{rounds[s.id]}</span>}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-gray-500">
                    {testFree ? t('SAT 반영 안 함', 'Test-free')
                      : hasRange ? <>SAT <strong className="font-semibold text-gray-700">{s.sat_mid50_low}–{s.sat_mid50_high}</strong>{pos && <> · {pos}</>}</>
                      : t('SAT 범위 자료 없음', 'No SAT range on file')}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-bold tabular-nums text-gray-900">{rate ? `${rate.v}%` : '—'}</span>
                  <span className="block text-[10px] text-gray-400">{rate ? rate.label : t('합격률', 'Admit rate')}</span>
                </span>
              </button>
            )
          })}
          {extra > 0 && (
            <button data-dash-targets-more onClick={toggle} aria-expanded={all} className="flex w-full items-center justify-center gap-1 border-t border-gray-100 px-4 py-2.5 text-sm font-semibold text-blue-600 active:bg-gray-50">
              {all ? t('접기', 'Show less') : t(`나머지 ${extra}곳 더 보기`, `Show ${extra} more`)}<ChevronDown size={16} className={`transition-transform ${all ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      )}
      {schools.length > 0 && (
        <p className="mt-auto border-t border-gray-100 px-4 py-2.5 text-[11px] leading-relaxed text-gray-400">
          {satText
            ? t(`'범위 아래·안·위'는 합격자 가운데 50%의 SAT 범위(공식 자료)에서 내 SAT ${satText}의 자리예요. 합격 가능성이 아니에요.`, `“Below / within / above” is where your SAT ${satText} sits on the middle-50% range of admitted students (official data), not a prediction.`)
            : t('SAT 범위는 합격자 가운데 50%의 점수(공식 자료)예요. SAT 점수를 적으면 내 자리가 보여요.', 'SAT range = middle 50% of admitted students (official data). Add an SAT score to see where yours sits.')}
        </p>
      )}
    </section>
  )
}
