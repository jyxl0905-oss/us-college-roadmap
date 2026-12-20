import { PageSkeleton } from '../ui/Skeleton'
import { saveProfile } from '../lib/profile'
import { isDemoUser, demoStore } from '../demo/demoData'
import { Lock, Lightbulb } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ProfileRow } from '../lib/profile'
import { profileGrade } from '../lib/profile'
import { navigate } from '../lib/router'
import { supabase } from '../lib/supabase'
import AppShell, { TAB_ICONS } from './AppShell'
import { t } from '../i18n'
import { gpaBandLabels } from '../onboarding/labels'
import { loadAppRecords, ACTIVITY_MAX, HONOR_MAX, essayStatusKo, type AppRecords } from './appData'
import { loadPlans, cycleSeasons, type Plan } from './plans'

const GUIDE_KEY = 'commonapp_guide_collapsed'

// ✍️ 승인된 작성 가이드 6줄 (VIRTUAL_COMMONAPP_SPEC §3)
const GUIDE = () => [
  t('활동은 최대 10개, 중요한 순서대로 — 위에서부터 읽혀요', 'Up to 10 activities, most important first — readers start from the top'),
  t('설명 150자: 무엇을·어떻게·결과가 뭐였는지, 숫자가 있으면 숫자로', '150-character description: what, how, and the result — use numbers when you have them'),
  t('수상은 최대 5개, 인정 범위(교내→국제)를 정확히', 'Up to 5 honors, with the exact level of recognition (school → international)'),
  t('시험 점수는 학교마다 제출 정책이 달라요 — 리포트의 시험 정책 칩 확인', 'Test-score policies differ by school — check the test policy chip in your report'),
  t('지원 라운드는 ED 1곳·REA 규칙을 지키고, 마감은 반드시 공식 페이지에서 최종 확인', 'Follow the ED (one school) and REA rules, and always confirm deadlines on the official page'),
  t('에세이는 원서 시즌 전에 초안 — 12학년 가을은 시간이 없어요', 'Draft essays before application season — there is no time in fall of 12th grade'),
]

interface AppHomeProps {
  userId: string
  profile: ProfileRow
  onProfileChange?: (p: ProfileRow) => void
}

// F5 내 원서 홈 — 5개 섹션 채움 정도 + 짧은 작성 가이드
export default function AppHome({ userId, profile, onProfileChange }: AppHomeProps) {
  const [roleSaving, setRoleSaving] = useState(false)
  // 사용자 유형 전환 (학생 ↔ 부모) — 문구만 바뀌고 기록은 그대로
  const switchRole = async (role: 'student' | 'parent') => {
    if (roleSaving || (profile.user_role ?? 'student') === role) return
    setRoleSaving(true)
    const next = { ...profile, user_role: role }
    try { await saveProfile(userId, next); onProfileChange?.(next) } catch (e) { alert((e as Error).message) } finally { setRoleSaving(false) }
  }
  const [rec, setRec] = useState<AppRecords | null>(null)
  const [plans, setPlans] = useState<Plan[]>([])
  const [appCount, setAppCount] = useState<{ total: number; assigned: number }>({ total: 0, assigned: 0 })
  const [guideOpen, setGuideOpen] = useState(() => localStorage.getItem(GUIDE_KEY) !== '1')

  useEffect(() => {
    loadAppRecords(userId).then(setRec).catch(() => { /* 전역 안내 띠가 표시함 */ })
    loadPlans(userId).then(setPlans)
    if (isDemoUser(userId)) {
      const rows = demoStore().applications
      setAppCount({ total: rows.length, assigned: rows.filter((r) => r.round).length })
    } else if (supabase) {
      supabase
        .from('applications')
        .select('school_id, round')
        .eq('user_id', userId)
        .then(({ data }) => {
          // 목표 학교 모드면 현재 목표 목록에 있는 학교만 집계 (예전 목표의 배정 행 제외)
          const rows = (data ?? []).filter(
            (r) => profile.target_mode !== 'schools' || profile.target_school_ids.includes(Number(r.school_id)),
          )
          setAppCount({ total: rows.length, assigned: rows.filter((r) => r.round).length })
        })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, profile.target_mode, profile.target_school_ids.join(',')])

  const grade = profileGrade(profile)
  const targetCount = profile.target_mode === 'schools' ? profile.target_school_ids.length : 0
  const tierMode = profile.target_mode === 'tier' && profile.target_tier !== null // 티어 목표도 지원 학교 탭이 열림

  // 시험: 점수 기록 / 응시 예정(날짜만) / 준비 중(표시만)
  const scoredTests = rec ? rec.tests.filter((x) => x.total !== null).length : 0
  const plannedTests = rec ? rec.tests.filter((x) => x.total === null && x.taken_on !== null).length : 0
  const prepOnly = rec ? rec.tests.some((x) => x.total === null && x.taken_on === null) : false
  const testSub = scoredTests + plannedTests > 0
    ? [scoredTests > 0 ? t(`점수 ${scoredTests}건`, `${scoredTests} score${scoredTests === 1 ? '' : 's'}`) : '', plannedTests > 0 ? t(`응시 예정 ${plannedTests}건`, `${plannedTests} planned`) : ''].filter(Boolean).join(' · ')
    : prepOnly ? t('준비 중', 'Preparing') : t('아직 기록 없음', 'No scores yet')
  const sections = rec
    ? [
        (() => {
          const cyc = cycleSeasons().map((s) => s.label)
          const mine = plans.filter((p) => cyc.includes(p.season_label))
          const done = mine.filter((p) => p.status === 'done').length
          return { path: '/app/plans', Icon: TAB_ICONS.plans, title: t('내 계획', 'My plans'), sub: mine.length > 0 ? t(`이번 학년도 ${mine.length}개 · 완료 ${done}`, `${mine.length} this school year · ${done} done`) : t('계획을 적으면 6축에 점선으로', 'Add plans to see them as a dashed line on the 6 axes'), pct: mine.length > 0 ? done / mine.length : 0 }
        })(),
        { path: '/app/activities', Icon: TAB_ICONS.activities, title: t('활동 · 수상', 'Activities · Honors'), sub: t(`활동 ${rec.activities.length}/${ACTIVITY_MAX} · 수상 ${rec.honors.length}/${HONOR_MAX}`, `Activities ${rec.activities.length}/${ACTIVITY_MAX} · Honors ${rec.honors.length}/${HONOR_MAX}`), pct: Math.min(1, (rec.activities.length / ACTIVITY_MAX + rec.honors.length / HONOR_MAX) / 2) },
        { path: '/app/testing', Icon: TAB_ICONS.testing, title: t('시험', 'Testing'), sub: testSub, pct: scoredTests > 0 ? 1 : rec.tests.length > 0 ? 0.3 : 0 },
        { path: '/app/education', Icon: TAB_ICONS.education, title: t('학업', 'Education'), sub: t(`${grade}학년 · GPA ${profile.gpa_band ? gpaBandLabels[profile.gpa_band] ?? profile.gpa_band : '미입력'} · 과목 ${rec.courses.length}개`, `Grade ${grade} · GPA ${profile.gpa_band ? gpaBandLabels[profile.gpa_band] ?? profile.gpa_band : 'not set'} · ${rec.courses.length} course${rec.courses.length === 1 ? '' : 's'}`), pct: profile.gpa_band ? (rec.courses.length > 0 ? 1 : 0.5) : 0 },
        { path: '/targets', Icon: TAB_ICONS.targets, title: t('목표 학교', 'Target schools'), sub: targetCount > 0 ? t(`${targetCount}곳 · 내 위치 보기 · AI 추천`, `${targetCount} school${targetCount === 1 ? '' : 's'} · where I stand · AI suggestions`) : tierMode ? t('티어 목표 · 학교를 직접 골라 보기', 'Tier goal · pick specific schools') : t('아직 없음 · 학교 고르기 · AI 추천 받기', 'None yet · pick schools · get AI suggestions'), pct: targetCount > 0 ? 1 : 0 },
        { path: '/app/colleges', Icon: TAB_ICONS.colleges, title: t('지원 학교', 'My colleges'), sub: targetCount > 0 ? t(`목표 ${targetCount}곳 · 라운드 배정 ${appCount.assigned}곳`, `${targetCount} target${targetCount === 1 ? '' : 's'} · ${appCount.assigned} assigned a round`) : tierMode ? t(`티어 목표 · 라운드 배정 ${appCount.assigned}곳`, `Tier target · ${appCount.assigned} assigned a round`) : t('목표 학교를 먼저 정해요', 'Pick your target schools first'), pct: targetCount > 0 ? Math.min(1, appCount.assigned / targetCount) : tierMode && appCount.assigned > 0 ? 1 : 0 },
        { path: '/app/writing', Icon: TAB_ICONS.writing, title: t('에세이', 'Essays'), sub: rec.essays.length > 0 ? rec.essays.map((e) => essayStatusKo[e.status]).slice(0, 3).join(' · ') : t('아직 없음', 'None yet'), pct: rec.essays.length > 0 ? rec.essays.filter((e) => e.status === 'done').length / rec.essays.length : 0 },
      ]
    : []

  return (
    <AppShell tab="home" title={t('내 원서', 'My application')}>
      {/* 폰: 메뉴 목록이 맨 위(order), 안내·설정은 그 아래. 넓은 화면은 예전 순서 그대로 */}
      <div className="flex flex-col">
      <div className="order-2 md:order-1">
      {/* 원서 준비도·성적 요약은 홈 화면 한 곳에서만 보여 줌 (겹침 정리) */}
      <button data-app-home-link onClick={() => navigate(isDemoUser(userId) ? '/demo' : '/')} className="mt-4 flex w-full items-center justify-between rounded-xl border-2 border-blue-100 bg-blue-50 px-4 py-3 text-left text-sm font-semibold text-blue-800 active:bg-blue-100">
        <span>{t('원서 준비도와 지금 성적은 홈에서 한눈에 봐요', 'See your readiness and current scores on Home')}</span>
        <span aria-hidden="true">→</span>
      </button>

      <p className="mt-3 text-sm text-gray-500">
        {t(`실제 Common App 형식 그대로, ${grade}학년부터 미리 채워두는 나만의 원서예요. 12학년 원서 시즌에 여기서 그대로 옮기면 돼요.`, `Your own application in the real Common App format, filled in ahead of time from grade ${grade}. In 12th-grade application season, just copy it over.`)}
      </p>
      <p className="mt-2 flex items-center gap-1 text-xs text-gray-400">
        <Lock size={12} strokeWidth={2} />{t('여기 기록한 기록과 내용은 오직 유저님만 볼 수 있어요.', 'Everything you record here is visible only to you.')}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-600">
        <span>{t('사용하는 사람', 'Who uses this account')}</span>
        {(['student', 'parent'] as const).map((r) => (
          <button key={r} onClick={() => void switchRole(r)} disabled={roleSaving} className={`rounded-full px-3 py-1 font-semibold ${(profile.user_role ?? 'student') === r ? 'bg-gray-900 text-white' : 'border border-gray-200 text-gray-600'}`}>
            {r === 'student' ? t('학생 본인', 'Student') : t('부모님', 'Parent')}
          </button>
        ))}
        <span className="text-[11px] text-gray-400">{t('부모님이면 화면 문구가 "자녀" 기준으로 바뀌어요', 'Parents see wording about “your child”')}</span>
      </div>

      </div>
      <div className="order-1 md:order-2">
      {!rec ? (
        <PageSkeleton compact />
      ) : (
        <>
        {/* 폰: 한 묶음 목록 — 한 화면에 전부 보이게 낮은 줄로 */}
        <div data-app-list className="mt-4 overflow-hidden rounded-2xl border-2 border-gray-200 bg-white md:hidden">
          {sections.map((s, i) => (
            <button key={s.path} onClick={() => navigate(s.path)} className={`flex w-full items-center gap-3 px-3.5 py-3 text-left active:bg-gray-50 ${i > 0 ? 'border-t border-gray-100' : ''}`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><s.Icon size={20} strokeWidth={1.9} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-gray-900">{s.title}</span>
                <span className="block truncate text-[13px] text-gray-500">{s.sub}</span>
              </span>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-gray-400">{Math.round(s.pct * 100)}%</span>
              <span className="shrink-0 text-gray-300">›</span>
            </button>
          ))}
          {[
            { path: '/app/recommenders', Icon: TAB_ICONS.recommenders, title: t('추천서', 'Recommendations'), sub: t('누구에게 부탁할지 · 학교별 장수', 'Who to ask · letters per school') },
            { path: '/app/interest', Icon: TAB_ICONS.interest, title: t('관심 표현', 'Demonstrated interest'), sub: t('학교가 보는지 · 내가 한 것 기록', 'Which schools track it · log what you did') },
          ].map((s) => (
            <button key={s.path} onClick={() => navigate(s.path)} className="flex w-full items-center gap-3 border-t border-gray-100 px-3.5 py-3 text-left active:bg-gray-50">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><s.Icon size={20} strokeWidth={1.9} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-gray-900">{s.title}</span>
                <span className="block truncate text-[13px] text-gray-500">{s.sub}</span>
              </span>
              <span className="shrink-0 text-gray-300">›</span>
            </button>
          ))}
        </div>
        <div className="mt-5 hidden flex-col gap-2.5 md:flex">
          {sections.map((s) => (
            <button
              key={s.path}
              onClick={() => navigate(s.path)}
              className="w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5 text-left active:bg-gray-50"
            >
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 font-semibold text-gray-900">
                  <s.Icon size={18} strokeWidth={2} />{s.title}
                </p>
                <span className="text-gray-300">›</span>
              </div>
              <p className="mt-0.5 text-sm text-gray-500">{s.sub}</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.round(s.pct * 100)}%` }} />
              </div>
            </button>
          ))}
        </div>
        </>
      )}
      </div>
      <div className="order-3">

      {/* 작성 가이드 */}
      <div className="mt-6 rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5">
        <button
          onClick={() => {
            const next = !guideOpen
            setGuideOpen(next)
            localStorage.setItem(GUIDE_KEY, next ? '0' : '1')
          }}
          className="flex w-full items-center justify-between text-left"
        >
          <span className="flex items-center gap-1.5 font-semibold text-gray-900"><Lightbulb size={17} strokeWidth={2} />{t('Common App은 이렇게 채워요', 'How to fill in the Common App')}</span>
          <span className="text-sm text-gray-400">{guideOpen ? t('접기', 'Collapse') : t('펼치기', 'Expand')}</span>
        </button>
        {guideOpen && (
          <ol className="mt-3 flex flex-col gap-2 text-sm leading-relaxed text-gray-600">
            {GUIDE().map((g, i) => (
              <li key={i} className="flex gap-2">
                <span className="shrink-0 font-semibold text-blue-600">{i + 1}.</span>
                <span>{g}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
      </div>
      </div>
    </AppShell>
  )
}
