import { PageSkeleton } from './ui/Skeleton'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { emptyAnswers, type OnboardingAnswers } from './lib/types'
import { supabase, isSupabaseConfigured } from './lib/supabase'
import { answersToRow, loadProfile, saveProfile, type ProfileRow } from './lib/profile'
import { setRole } from './lib/role'
import { currentSeasonLabel, currentSchoolYearEnd } from './lib/academics'
import EmailStep, { RESEARCH_CONSENT_KEY } from './auth/EmailStep'
import NicknameStep from './auth/NicknameStep'
import FirstSetup, { type SetupStatus } from './auth/FirstSetup'
import { clearViewAs } from './lib/viewAs'
import RolloverGate from './RolloverGate'
import { markSeenGrade } from './lib/seenGrade'
import { setCheckinPending, clearCheckinPending } from './lib/checkinPending'
import SchoolsListPage from './browse/SchoolsListPage'
import SchoolDetailPage from './browse/SchoolDetailPage'
import ComparePage from './browse/ComparePage'
import { usePath, navigate, redirect } from './lib/router'
import { logout } from './lib/logout'
import ErrorBoundary from './ErrorBoundary'
import LoadErrorBanner from './LoadErrorBanner'
import { demoProfile, devPublicProfile, DEMO_USER_ID } from './demo/demoProfile'
import { getLang, t, setLang, savedLang } from './i18n'
import TopNav from './nav/TopNav'
import AppNav from './nav/AppNav'
import { profileBus } from './assistant/profileBus'
import { Eye, Compass, AlertTriangle, ClipboardList, CalendarDays, RefreshCw, PenLine } from 'lucide-react'

// 무거운 화면(차트·리포트·보드·온보딩)은 필요할 때만 내려받음 — 둘러보기 첫 로딩을 가볍게
const OnboardingFlow = lazy(() => import('./onboarding/OnboardingFlow'))
const DevPicksTest = lazy(() => import('./report/AiSchoolPicks').then(async (m) => { const d = await import('./demo/demoProfile'); return { default: () => <m.default userId="pickstest" profile={d.demoProfile()} /> } }))
const DevInterestTest = lazy(() => import('./app/InterestTab').then(async (m) => { const d = await import('./demo/demoProfile'); return { default: () => <m.default userId={d.DEMO_USER_ID} profile={d.demoProfile()} /> } }))
const DevPlansTest = lazy(() => import('./app/PlansTab').then(async (m) => { const d = await import('./demo/demoProfile'); return { default: () => <m.default userId={d.DEMO_USER_ID} majorKey="cs" domestic={d.devPublicProfile()?.applicant_status === 'domestic'} /> } }))
const SharedReportPage = lazy(() => import('./share/SharedReportPage'))
const SettingsPage = lazy(() => import('./account/SettingsPage'))
const DevSettings = lazy(() => import('./account/SettingsPage').then(async (m) => { const d = await import('./demo/demoProfile'); return { default: () => { const [p, setP] = useState(d.demoProfile()); return <m.default userId={d.DEMO_USER_ID} email="dev@example.com" profile={p} onProfileChange={setP} /> } } }))
const DevGuideTest = lazy(() => import('./guide/CourseGuidePage').then(async (m) => { const d = await import('./demo/demoProfile'); return { default: () => <m.default userId={d.DEMO_USER_ID} profile={d.demoProfile()} /> } }))
const DevRecTest = lazy(() => import('./app/RecommendersTab').then(async (m) => { const d = await import('./demo/demoProfile'); return { default: () => <m.default userId={d.DEMO_USER_ID} profile={d.demoProfile()} /> } }))
const ReportView = lazy(() => import('./report/ReportView'))
const ReportsListPage = lazy(() => import('./report/ReportsListPage'))
const Dashboard = lazy(() => import('./home/Dashboard'))
const CheckinFlow = lazy(() => import('./checkin/CheckinFlow'))
const GuideView = lazy(() => import('./report/GuideView'))
const DeadlinesPage = lazy(() => import('./deadlines/DeadlinesPage'))
const AppRouter = lazy(() => import('./app/AppRouter'))
const MajorRoadmapPage = lazy(() => import('./major/MajorRoadmapPage'))
const AdminPage = lazy(() => import('./admin/AdminPage'))
const AssistantDock = lazy(() => import('./assistant/AssistantDock'))
const TargetsPage = lazy(() => import('./report/TargetsPage'))
const MajorsIndexPage = lazy(() => import('./major/MajorsIndexPage'))
const CourseGuidePage = lazy(() => import('./guide/CourseGuidePage'))
const ApGuidePage = lazy(() => import('./guide/ApGuidePage'))
const CostGuidePage = lazy(() => import('./guide/CostGuidePage'))
const EssaysThatWorkedPage = lazy(() => import('./guide/EssaysThatWorkedPage'))
const AdmitCasesPage = lazy(() => import('./cases/AdmitCasesPage'))
const CaseProfilePage = lazy(() => import('./cases/CaseProfilePage'))
const MusicSchoolsPage = lazy(() => import('./guide/MusicSchoolsPage'))
const ProgramsGuidePage = lazy(() => import('./guide/ProgramsGuidePage'))
const EnglishGuidePage = lazy(() => import('./guide/EnglishGuidePage'))
const ApplyPlansPage = lazy(() => import('./guide/ApplyPlansPage'))
const AiConsultantPage = lazy(() => import('./guide/AiConsultantPage'))
const MajorTrendsPage = lazy(() => import('./major/MajorTrendsPage'))
const AboutPage = lazy(() => import('./about/AboutPage'))
const LegalPage = lazy(() => import('./about/LegalPage'))
const MapPage = lazy(() => import('./browse/MapPage'))
const IntlTopPage = lazy(() => import('./browse/IntlTopPage'))
// 개발용: /admin?demo=1 → 샘플 데이터로 레이아웃 확인 (프로덕션 빌드에서 제거됨)
const AdminDemo = import.meta.env.DEV
  ? lazy(async () => {
      const [{ default: Page }, { default: demo }, { default: usage }] = await Promise.all([import('./admin/AdminPage'), import('./admin/demo-stats.json'), import('./admin/demo-usage.json')])
      return { default: () => <Page email="demo" demo={demo as unknown as Parameters<typeof Page>[0]['demo']} demoUsage={usage as unknown as Parameters<typeof Page>[0]['demoUsage']} /> }
    })
  : () => null
import LandingPage from './landing/LandingPage'
import CaseListCard from './cases/CaseListCard'
import MainHome from './home/MainHome'
import ReportGate from './report/ReportGate'
import { readPrefillSchoolIds, clearPrefill } from './browse/prefill'
import { logEvent } from './lib/analytics'
import { logVisit } from './lib/visit'

const PENDING_KEY = 'pending_answers' // 매직 링크로 나갔다 돌아와도 온보딩 답변 유지

function loadPending(): OnboardingAnswers | null {
  try {
    const raw = localStorage.getItem(PENDING_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    // 예전 버전에서 저장된 답변에 새 필드(infoSources 등)가 없을 수 있음 → 기본값과 병합
    return { ...emptyAnswers, ...(parsed as Partial<OnboardingAnswers>) }
  } catch {
    localStorage.removeItem(PENDING_KEY)
    return null
  }
}

// 만료·사용된 매직 링크로 돌아온 경우 URL 해시에 에러가 담겨 옴 → 홈 대신 이메일 화면(안내 문구 포함)부터
const cameFromAuthError = window.location.hash.includes('error')

// 리포트 전용: 데스크톱에서 2열(본문+사이드 패널) 허용
function WideScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-gray-50">
      <div className="mx-auto max-w-md px-5 py-8 lg:max-w-5xl">{children}</div>
    </div>
  )
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-gray-50">
      <div className="mx-auto max-w-md px-5 py-8">{children}</div>
    </div>
  )
}

type GuestPhase = 'home' | 'email' // 개편: 게스트 온보딩·프리뷰 제거 (온보딩은 로그인 후 /report 게이트에서)

// 다른 브라우저에서 매직 링크를 연 경우: 서버에 보관된 온보딩 답변(take_onboarding)을 한 번 가져옴
function StashFetcher({ userId, onDone }: { userId: string; onDone: (r: { answers: OnboardingAnswers; research_consent: boolean } | null) => void }) {
  useEffect(() => {
    let cancelled = false
    const finish = (r: { answers: OnboardingAnswers; research_consent: boolean } | null) => { if (!cancelled) onDone(r) }
    let token: string | null = null
    try { token = sessionStorage.getItem('stash_token'); sessionStorage.removeItem('stash_token') } catch { /* ignore */ }
    if (!supabase || !token) { finish(null); return }
    const timer = window.setTimeout(() => finish(null), 6000)
    supabase.rpc('take_onboarding', { p_token: token }).then(({ data }) => {
      window.clearTimeout(timer)
      const d = data as { answers?: Partial<OnboardingAnswers>; research_consent?: boolean } | null
      finish(d?.answers ? { answers: { ...emptyAnswers, ...d.answers }, research_consent: !!d.research_consent } : null)
    }, () => { window.clearTimeout(timer); finish(null) })
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [userId]) // eslint-disable-line react-hooks/exhaustive-deps
  return <LoadingScreen />
}

// 체험 모드 화면 — 상단 안내 띠 + 가상 학생 리포트 (기본기·용어집도 열람 가능)
// 영어권 브라우저로 한국어 주소에 처음 온 방문자에게 영어판 안내 (자동 이동 대신 — 검색엔진 권장 방식)
function EnSuggestBanner() {
  const [hidden, setHidden] = useState(() => {
    try {
      if (getLang() !== 'ko' || savedLang() !== null || localStorage.getItem('en_banner_dismissed') === '1') return true
      return (navigator.language || 'ko').toLowerCase().startsWith('ko')
    } catch { return true }
  })
  if (hidden) return null
  return (
    <div className="no-print border-b border-blue-100 bg-blue-50 px-4 py-2 text-center text-xs text-blue-900">
      This site is also available in English.{' '}
      <button onClick={() => setLang('en')} className="font-semibold underline">Switch to English</button>
      <button onClick={() => { try { localStorage.setItem('en_banner_dismissed', '1') } catch { /* ignore */ } setHidden(true) }} aria-label="Dismiss" className="ml-3 text-blue-400">✕</button>
    </div>
  )
}

// 체험 모드 상단 바 — 예시 대시보드 · 시즌 리포트 · 목표 학교 · 내 원서를 오가며 둘러보기 + 가입 유도
function DemoBar({ active }: { active: 'home' | 'report' | 'targets' | 'app' }) {
  const tabs: [typeof active, string, string][] = [
    ['home', '/demo', t('대시보드', 'Dashboard')],
    ['report', '/demo/reports/current', t('리포트', 'Report')],
    ['targets', '/demo/targets', t('목표 학교', 'Targets')],
    ['app', '/demo/app', t('내 원서', 'My App')],
  ]
  return (
    <div className="no-print z-30 border-b border-amber-200 bg-amber-50/95 backdrop-blur md:sticky md:top-[49px]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2">
        <span className="flex items-center gap-1 text-xs font-semibold text-amber-900"><Eye size={14} strokeWidth={2} />{t('체험 모드 · 가상의 11학년 CS 지망 학생 · 저장 안 됨', 'Demo · fictional grade-11 CS student · nothing is saved')}</span>
        <div className="flex gap-1">
          {tabs.map(([k, to, label]) => (
            <button key={k} onClick={() => navigate(to)} className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${active === k ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 ring-1 ring-amber-200'}`}>{label}</button>
          ))}
        </div>
        <button onClick={() => navigate('/')} className="ml-auto rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">{t('내 것 만들기 (무료)', 'Make mine — free')}</button>
      </div>
    </div>
  )
}

function DemoHome() {
  setRole('student') // 체험 학생은 항상 학생 기준 문구
  const [profile] = useState(demoProfile)
  const [guide, setGuide] = useState(false)
  if (guide) return <Screen><GuideView onBack={() => setGuide(false)} /></Screen>
  return (
    <>
      <DemoBar active="home" />
      <WideScreen>
        <Dashboard userId={DEMO_USER_ID} profile={profile} demo onOpenGuide={() => setGuide(true)} />
      </WideScreen>
    </>
  )
}

function DemoReport({ list = false }: { list?: boolean }) {
  setRole('student')
  const [profile] = useState(demoProfile)
  const [guide, setGuide] = useState(false)
  if (guide) return <Screen><GuideView onBack={() => setGuide(false)} /></Screen>
  return (
    <>
      <DemoBar active="report" />
      {list ? <ReportsListPage userId={DEMO_USER_ID} profile={profile} demo /> : (
        <WideScreen>
          <ReportView userId={DEMO_USER_ID} profile={profile} demo onLogout={() => navigate('/')} onOpenGuide={() => setGuide(true)} />
        </WideScreen>
      )}
    </>
  )
}

function DemoTargets() {
  setRole('student')
  const [profile] = useState(demoProfile)
  return (
    <>
      <DemoBar active="targets" />
      <TargetsPage userId={DEMO_USER_ID} profile={profile} />
    </>
  )
}

function DemoApp({ path }: { path: string }) {
  setRole('student') // 체험 학생은 항상 학생 기준 문구
  const [profile, setProfile] = useState(demoProfile)
  return (
    <>
      <DemoBar active="app" />
      <AppRouter path={path} userId={DEMO_USER_ID} profile={profile} onProfileChange={setProfile} />
    </>
  )
}

// 없는 주소 — 검색엔진 수집 제외(noindex) + 주요 페이지로 안내
function NotFound() {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    const prev = document.title
    document.title = t('페이지를 찾을 수 없어요 | 미국 대입 로드맵', 'Page not found | US College Roadmap')
    return () => { meta.remove(); document.title = prev }
  }, [])
  return (
    <Screen>
      <div className="py-16 text-center">
        <p className="flex justify-center text-blue-600"><Compass size={40} strokeWidth={1.9} /></p>
        <h1 className="mt-4 text-xl font-bold text-gray-900">{t('페이지를 찾을 수 없어요', 'Page not found')}</h1>
        <p className="mt-2 text-sm text-gray-500">{t('주소가 바뀌었거나 잘못 입력됐을 수 있어요.', 'The address may have changed or been mistyped.')}</p>
        <div className="mt-6 flex flex-col gap-2">
          <button onClick={() => navigate('/')} className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white active:bg-blue-700">{t('홈으로', 'Go home')}</button>
          <button onClick={() => navigate('/schools')} className="w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3 font-semibold text-gray-700 active:bg-gray-50">{t('대학 둘러보기', 'Browse colleges')}</button>
        </div>
      </div>
    </Screen>
  )
}

// 렌더 중 이동 대신 effect에서 이동. 기록을 쌓지 않고 바꿔치기(redirect) — 뒤로가기 시 다시 튕기지 않도록
function Redirect({ to }: { to: string }) {
  useEffect(() => { redirect(to) }, [to])
  return <LoadingScreen />
}

// 학년을 아는지 — 설문을 했거나 학년만 고른 유저는 grad_year가 있음. 스텁 프로필(구글 로그인 직후)만 null
const isOnboarded = (p: ProfileRow | null): boolean => !!p && p.grad_year !== null

// TopNav에 온보딩 상태 알림 (미완료 유저는 '홈'과 '리포트' 링크가 분리됨)
function broadcastOnboarded(v: boolean) {
  try { window.dispatchEvent(new CustomEvent('app:onboarded', { detail: v })) } catch { /* ignore */ }
}

// /report — 학년을 아직 안 고른 유저: 학년만 고르면 바로 리포트가 열림. 12문항 설문은 선택
function GateFlow({ userId, profile, onDone }: { userId: string; profile: ProfileRow; onDone: (p: ProfileRow) => void }) {
  const [started, setStarted] = useState(false)
  if (!started) return <Screen><ReportGate userId={userId} profile={profile} onProfileChange={onDone} onStart={() => setStarted(true)} /></Screen>
  return (
    <OnboardingFlow
      onExit={() => setStarted(false)}
      onComplete={async (answers) => {
        const row = answersToRow(answers, profile.nickname ?? '', profile.research_consent)
        // 온보딩 전 담아둔 목표 학교 보존: 답변이 미정이면 기존 목록 유지, 학교 선택이면 합집합
        const prevIds = profile.target_mode === 'schools' ? profile.target_school_ids : []
        if (prevIds.length > 0) {
          if (row.target_mode === 'schools') row.target_school_ids = [...new Set([...prevIds, ...row.target_school_ids])]
          else if (row.target_mode === 'undecided' || !row.target_mode) { row.target_mode = 'schools'; row.target_school_ids = prevIds; row.target_tier = null }
        }
        try {
          await saveProfile(userId, row)
        } catch {
          alert(t('저장에 실패했어요. 네트워크를 확인하고 다시 시도해 주세요.', 'Could not save. Check your connection and try again.'))
          throw new Error('save failed') // 온보딩 초안이 지워지지 않도록 실패를 알림
        }
        markSeenGrade(userId, row.grad_year)
        localStorage.removeItem(PENDING_KEY)
        onDone({ ...profile, ...row, user_id: userId })
        navigate('/')
      }}
    />
  )
}

// 처음 로그인: 지원 신분과 학년 두 가지만 고르면 프로필을 만들고 바로 시작 (둘 다 설정에서 언제든 바꿀 수 있음)
function StubCreator({ userId, onDone }: { userId: string; onDone: (p: ProfileRow) => void }) {
  const create = async (status: SetupStatus, grade: number, usState: string | null) => {
    const { data } = await supabase!.auth.getUser()
    const meta = (data.user?.user_metadata ?? {}) as { full_name?: string; name?: string }
    const nickname = (meta.full_name || meta.name || data.user?.email?.split('@')[0] || '').trim().slice(0, 30) || null
    const prefill = readPrefillSchoolIds()
    let ref: string | null = null
    try { ref = localStorage.getItem('ref_source') } catch { /* ignore */ }
    const row: ProfileRow = {
      nickname,
      grad_year: currentSchoolYearEnd() + (12 - grade), applicant_status: status, has_counselor: null, school_accredited: null,
      major_primary: null, major_secondary: null,
      target_mode: prefill.length > 0 ? 'schools' : null, target_school_ids: prefill, target_tier: null,
      gpa_band: null, math_course: null, sat_status: null, sat_band: null,
      ap_completed: null, ap_current: null, toefl_status: null,
      activity_spike: null, activity_leadership: null, activity_validation: null,
      quiz_answers: null, info_sources: null,
      research_consent: localStorage.getItem(RESEARCH_CONSENT_KEY) === '1',
      lang: getLang(), ref_source: ref, us_state: usState,
    }
    // 저장에 실패하면 여기서 던져서 화면에 '다시 눌러 주세요'가 뜸 (저장 안 된 프로필로 넘어가면 이후 저장이 조용히 0건이 됨)
    await saveProfile(userId, row)
    clearPrefill()
    markSeenGrade(userId, row.grad_year) // 방금 고른 학년이라 '새 학년' 확인 창은 띄우지 않음
    clearViewAs() // 로그인 전에 화면에서 골라 둔 보기 대신 방금 고른 신분을 따라가게
    logEvent(userId, 'signup')
    onDone({ ...row, user_id: userId })
  }
  return <Screen><FirstSetup onSubmit={create} onLogout={() => logout()} /></Screen>
}

function LoadingScreen() {
  return (
    <Screen>
      <PageSkeleton />
    </Screen>
  )
}

// 개발 전용(/?hometest): 설문을 안 한 새 계정의 홈 → 학년을 고르면 대시보드. =report 는 리포트 첫 화면 → 리포트
function DevHomeTest() {
  const [p, setP] = useState<ProfileRow>({
    ...demoProfile(), grad_year: null, applicant_status: null, has_counselor: null, school_accredited: null, major_primary: null, major_secondary: null,
    target_mode: null, target_school_ids: [], target_tier: null, gpa_band: null, math_course: null, sat_status: null, sat_band: null, ap_completed: null, ap_current: null,
    toefl_status: null, activity_spike: null, activity_leadership: null, activity_validation: null,
  })
  const report = window.location.search.includes('hometest=report')
  if (p.grad_year === null) return report
    ? <Screen><ReportGate userId={DEMO_USER_ID} profile={p} onProfileChange={setP} onStart={() => {}} /></Screen>
    : <MainHome userId={DEMO_USER_ID} profile={p} onProfileChange={setP} />
  return <WideScreen>{report
    ? <ReportView userId={DEMO_USER_ID} profile={p} demo onLogout={() => {}} onOpenGuide={() => {}} />
    : <Dashboard userId={DEMO_USER_ID} profile={p} onOpenGuide={() => {}} />}</WideScreen>
}

// 개발 전용(/?setuptest): 처음 로그인했을 때의 두 가지 질문 → 고르면 그 값으로 대시보드 (저장 안 함)
function DevSetupTest() {
  const [p, setP] = useState<ProfileRow | null>(null)
  if (!p) return <Screen><FirstSetup onLogout={() => {}} onSubmit={async (status, grade, usState) => { clearViewAs(); setP({ ...demoProfile(), applicant_status: status, us_state: usState, grad_year: currentSchoolYearEnd() + (12 - grade) }) }} /></Screen>
  return <WideScreen><Dashboard userId={DEMO_USER_ID} profile={p} onOpenGuide={() => {}} /></WideScreen>
}

// 개발 전용(/?dashtest): 대시보드. seen_grade_… / checkin_pending_… 값을 바꾸면 새 학년 안내·시즌 체크인 줄도 확인 가능
function DevDashTest() {
  const [p, setP] = useState<ProfileRow>(demoProfile)
  return (
    <RolloverGate userId={DEMO_USER_ID} profile={p} onProfileChange={setP} onGraduate={async () => setP({ ...p, graduated: true })}>
      <WideScreen><Dashboard userId={DEMO_USER_ID} profile={p} onOpenGuide={() => {}} /></WideScreen>
    </RolloverGate>
  )
}

export default function App() {
  // 페이지 전환 애니메이션 — 경로가 바뀔 때만 클래스를 다시 붙임 (컴포넌트는 다시 만들지 않음)
  const pathForAnim = usePath()
  const mainRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = mainRef.current
    if (!el) return
    el.classList.remove('page-enter')
    void el.offsetWidth
    el.classList.add('page-enter')
  }, [pathForAnim])
  // 언어 전환 시 전체 리마운트 (t()가 모듈 변수 기반이라 key로 갱신)
  const [langKey, setLangKey] = useState(getLang())
  useEffect(() => {
    const on = () => {
      setLangKey(getLang())
      // 로그인 상태면 프로필에도 언어 저장 (알림 메일 언어) — 실패해도 무시
      supabase?.auth.getSession().then(({ data }) => {
        const uid = data.session?.user.id
        if (uid) supabase!.from('profiles').update({ lang: getLang() }).eq('user_id', uid).then(() => {})
      })
    }
    window.addEventListener('app:lang', on)
    return () => window.removeEventListener('app:lang', on)
  }, [])
  return (
    <ErrorBoundary>
      <Suspense fallback={<LoadingScreen />}>
        <TopNav key={`nav-${langKey}`} />
        <EnSuggestBanner key={`en-${langKey}`} />
        <AppNav key={`appnav-${langKey}`} />
        <Suspense fallback={null}><AssistantDock key={`ai-${langKey}`} /></Suspense>
        <div id="app-main" ref={mainRef}>
          <LoadErrorBanner />
          <AppRoutes key={langKey} />
        </div>
      </Suspense>
    </ErrorBoundary>
  )
}

function AppRoutes() {
  const [session, setSession] = useState<Session | null>(null)
  // 로그인 후 지정 경로로 이동 (예: /admin에서 로그인 요청한 경우)
  useEffect(() => {
    if (!session) return
    try {
      const to = localStorage.getItem('post_login_path')
      if (to) { localStorage.removeItem('post_login_path'); if (window.location.pathname !== to) navigate(to) }
    } catch { /* ignore */ }
  }, [session])
  const [sessionLoading, setSessionLoading] = useState(isSupabaseConfigured)
  const [profile, setProfile] = useState<ProfileRow | null>(devPublicProfile)
  const [profileLoadedFor, setProfileLoadedFor] = useState<string | null>(null) // 프로필 조회를 마친 user id
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profileRetry, setProfileRetry] = useState(0)
  const [pendingAnswers, setPendingAnswers] = useState<OnboardingAnswers | null>(loadPending)
  const [stashChecked, setStashChecked] = useState<string | null>(null) // 서버 보관 답변 확인한 user id
  // 항상 홈에서 시작 — 미인증 답변이 남아 있으면 홈에 '이어서 인증하기' 배너를 보여줌
  // (만료 링크로 돌아온 경우만 이메일 화면부터)
  const [phase, setPhase] = useState<GuestPhase>(cameFromAuthError ? 'email' : 'home')
  const path = usePath() // F1: /schools 라우팅
  setRole(profile?.user_role) // 부모 계정이면 하위 화면 문구를 '자녀' 기준으로
  // 지난 시즌(가장 최근 리포트 중 이번 시즌이 아닌 것) — 선택 사항인 시즌 체크인에 사용. undefined = 아직 조회 전, null = 없음
  const [prevSeason, setPrevSeason] = useState<string | null | undefined>(undefined)
  // TopNav 링크 구성용 — 온보딩 미완료 유저는 '홈'/'리포트' 분리
  useEffect(() => {
    // 프로필 로딩 중(null)에는 보내지 않음 — 기존 유저 상단바가 잠깐 '홈/리포트'로 갈라지는 깜빡임 방지
    if (!session) broadcastOnboarded(true)
    else if (profile) broadcastOnboarded(isOnboarded(profile))
  }, [session, profile])
  const [showGuide, setShowGuide] = useState(false)
  // AI 도우미(라우트 밖)와 프로필 공유 — 도우미에서 바꾼 동의 값도 여기 상태에 반영해 다른 화면 저장 때 덮이지 않게
  useEffect(() => { profileBus.set(session ? profile : null) }, [session, profile])
  useEffect(() => {
    profileBus.registerPatcher((patch) => setProfile((p) => (p ? { ...p, ...patch } : p)))
    return () => profileBus.registerPatcher(null)
  }, [])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession((prev) => {
        // 콜백 안에서 다른 Supabase 호출을 바로 하면 auth 락 교착 가능 → 다음 틱으로 미룸.
        // SIGNED_IN은 탭 복귀·토큰 갱신 때도 재발행되므로 '세션 없음 → 있음' 전환일 때만 로그인으로 기록
        if (event === 'SIGNED_IN' && s && prev?.user.id !== s.user.id) setTimeout(() => logEvent(s.user.id, 'login'), 0)
        return s
      })
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  // 세션 객체는 토큰 갱신(약 1시간마다·탭 복귀 시)마다 새로 생기므로 user id 기준으로만 프로필을 다시 불러옴
  // (세션 객체 기준이면 갱신 때마다 로딩 화면으로 바뀌며 리포트·원서 화면 상태가 날아감)
  const userId = session?.user.id ?? null

  // 누적 방문자 집계 — 세션 확인이 끝난 뒤 하루 한 번 (로그인 여부만 함께, 개인정보 없음)
  useEffect(() => {
    if (!sessionLoading) logVisit(!!userId)
  }, [sessionLoading, userId])

  // 접속자 집계용 하트비트 — 로그인 상태에서 접속 시 + 1분마다 last_seen 갱신 (운영 통계의 '현재 접속자', 실패는 무시)
  useEffect(() => {
    if (!supabase || !userId) return
    const beat = () => {
      supabase!.from('presence').upsert({ user_id: userId, last_seen: new Date().toISOString() }).then(() => {}, () => {})
    }
    beat()
    const iv = window.setInterval(() => { if (document.visibilityState === 'visible') beat() }, 60_000)
    const onVis = () => { if (document.visibilityState === 'visible') beat() }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.clearInterval(iv)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [userId])
  useEffect(() => {
    if (!userId) {
      setProfile(devPublicProfile())
      setProfileError(null)
      setProfileLoadedFor(null)
      return
    }
    let cancelled = false
    setProfileError(null)
    loadProfile(userId)
      .then((p) => {
        if (cancelled) return
        setProfile(p)
        setProfileLoadedFor(userId)
      })
      .catch((e: unknown) => {
        // 조회 실패를 '프로필 없음'으로 오인하면 기존 사용자에게 온보딩을 다시 시키고 덮어쓰게 됨 → 에러 화면으로
        if (!cancelled) setProfileError(e instanceof Error ? e.message : String(e))
      })
    return () => {
      cancelled = true
    }
  }, [userId, profileRetry])
  // 세션은 있는데 그 사용자의 프로필 조회가 아직 안 끝남 (effect 실행 전 첫 렌더 포함 — 온보딩 화면이 잠깐 비치는 일 방지)
  const profileLoading = userId !== null && profileLoadedFor !== userId && !profileError

  // 지난 시즌 확인 — 이번 시즌에 처음 들어온 거면 홈에 체크인 안내 한 줄을 띄움. 선택 기능이라 조회에 실패해도 화면을 막지 않음
  useEffect(() => {
    if (!userId || !supabase) {
      setPrevSeason(undefined)
      return
    }
    setPrevSeason(undefined)
    supabase
      .from('reports')
      .select('season_label')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(2)
      .then(({ data }) => {
        const labels = (data ?? []).map((r) => r.season_label as string)
        const now = currentSeasonLabel()
        if (labels.length > 0 && labels[0] !== now) setCheckinPending(userId, now)
        setPrevSeason(labels.find((l) => l !== now) ?? null)
      }, () => setPrevSeason(null))
  }, [userId])

  if (sessionLoading || profileLoading || (session && profile && prevSeason === undefined)) {
    return (
      <Screen>
        <PageSkeleton />
      </Screen>
    )
  }

  // 프로필 조회 실패 화면 — 프로필이 필요한 화면(/app·/deadlines·리포트)에서만 사용, 둘러보기 계열은 profile=null로 그대로 열림
  const profileErrorScreen =
    session && profileError ? (
      <Screen>
        <div className="py-16 text-center">
          <p className="flex justify-center text-amber-500"><AlertTriangle size={40} strokeWidth={1.9} /></p>
          <h1 className="mt-4 text-xl font-bold text-gray-900">{t('프로필을 불러오지 못했어요', "Couldn't load your profile")}</h1>
          <p className="mt-3 text-sm text-gray-500">{t('네트워크 상태를 확인하고 다시 시도해 주세요.', 'Check your connection and try again.')}</p>
          <p className="mt-2 text-xs text-gray-400">{profileError}</p>
          <button
            onClick={() => setProfileRetry((n) => n + 1)}
            className="mt-6 w-full rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white active:bg-blue-700"
          >
            {t('다시 시도', 'Retry')}
          </button>
          <button
            onClick={() => logout()}
            className="mt-3 w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5 font-semibold text-gray-700 active:bg-gray-50"
          >
            {t('로그아웃', 'Log out')}
          </button>
        </div>
      </Screen>
    ) : null

  // 운영자 통계 (서버 함수가 이메일 화이트리스트로 권한 검사)
  if (path === '/admin' || path === '/admin/') {
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('demo'))
      return <AdminDemo />
    if (!session)
      return (
        <Screen>
          <button onClick={() => navigate('/')} aria-label={t('홈으로', 'Back to home')} className="mb-2 rounded-lg p-2 text-gray-500 active:bg-gray-100">←</button>
          <EmailStep redirectPath="/admin" title={t('운영자 로그인', 'Admin login')} minimal />
        </Screen>
      )
    return <AdminPage email={session.user.email ?? null} />
  }
  // 처음 로그인한 계정(프로필 없음)은 어느 주소로 들어와도 두 가지 질문부터 — 고르고 나면 보던 주소가 그대로 열림
  // (약관·개인정보·공유 리포트는 그대로 열고, 홈은 아래에서 예전 답변 확인 뒤 같은 화면을 띄움)
  if (session && !profile && !profileError && path !== '/' && path !== '' && !/^\/(privacy|terms|s)(\/|$)/.test(path) && !loadPending()) {
    return <StubCreator userId={session.user.id} onDone={setProfile} />
  }
  if (path === '/map' || path === '/map/') {
    return <MapPage profile={profile} />
  }
  // 국제학생을 많이 뽑은 학교 순위 (학교 상세 /schools/<이름> 보다 먼저 확인)
  if (path === '/schools/international' || path === '/schools/international/') {
    return <IntlTopPage />
  }
  // F1: 대학 둘러보기 — 로그인 여부와 무관하게 고유 URL로 접근 가능
  if (path === '/schools' || path === '/schools/') {
    return <SchoolsListPage profile={profile} userId={session?.user.id ?? null} onProfileChange={setProfile} />
  }
  // F2: 학교 비교 (?ids=1,2,3)
  if (path === '/compare' || path === '/compare/') {
    return <ComparePage key={window.location.search} profile={profile} userId={session?.user.id ?? (import.meta.env.DEV && profile ? DEMO_USER_ID : null)} />
  }
  if (path === '/privacy' || path === '/privacy/') return <LegalPage kind="privacy" />
  if (path === '/terms' || path === '/terms/') return <LegalPage kind="terms" />
  if (path === '/about' || path === '/about/') {
    return <AboutPage />
  }
  if (path === '/demo/targets' || path === '/demo/targets/') {
    return <DemoTargets />
  }
  if (path === '/demo/reports' || path === '/demo/reports/') return <DemoReport list />
  if (path === '/demo/reports/current' || path === '/demo/reports/current/') return <DemoReport />
  // 체험 모드의 내 원서: 가상 학생 예시 기록으로 모든 탭을 둘러봄 (저장 안 됨)
  if (path === '/demo/app' || path.startsWith('/demo/app/')) {
    return <DemoApp path={path.slice(5)} />
  }
  // F5: 내 원서 (가상 Common App) — 로그인 전용, 9학년부터
  if (path === '/app' || path.startsWith('/app/')) {
    if (profileErrorScreen) return profileErrorScreen
    if (session && profile)
      return <AppRouter path={path} userId={session.user.id} profile={profile} onProfileChange={setProfile} />
    return (
      <Screen>
        <div className="py-16 text-center">
          <p className="flex justify-center text-blue-600"><ClipboardList size={40} strokeWidth={1.9} /></p>
          <h1 className="mt-4 text-xl font-bold text-gray-900">{t('내 원서', 'My Application')}</h1>
          <p className="mt-3 text-sm text-gray-500">{t('로그인하면 바로 기록을 시작할 수 있어요 — 질문 없이.', 'Log in and start recording right away — no questions asked.')}</p>
          <button
            onClick={() => navigate('/')}
            className="mt-6 w-full rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white active:bg-blue-700"
          >
            {t('로그인하러 가기', 'Go log in')}
          </button>
        </div>
      </Screen>
    )
  }
  // 전공 로드맵 (비로그인도 열람 가능, 계획 담기는 로그인 필요)
  if (path === '/majors/trends' || path === '/majors/trends/') {
    return <MajorTrendsPage />
  }
  if (path === '/majors' || path === '/majors/') {
    return <MajorsIndexPage />
  }
  // 학생이 공유한 읽기 전용 리포트 (카운슬러·부모님용, 로그인 불필요)
  if (path.startsWith('/s/')) {
    return <SharedReportPage token={path.slice(3).replace(/\/+$/, '')} />
  }
  // 체험 모드: 로그인 없이 가상 학생의 대시보드·리포트 전체를 둘러봄 (저장·기록 없음)
  if (path === '/demo' || path === '/demo/') {
    return <DemoHome />
  }
  // 수업 난이도 가이드 (비로그인도 열람 가능, 로그인 시 '지금 여기' 표시)
  if (path === '/guide/ap' || path === '/guide/ap/') {
    return <ApGuidePage />
  }
  if (path === '/guide/ai' || path === '/guide/ai/') {
    return <AiConsultantPage />
  }
  if (path === '/guide/apply' || path === '/guide/apply/') {
    return <ApplyPlansPage profile={profile} />
  }
  if (path === '/guide/english' || path === '/guide/english/') {
    return <EnglishGuidePage profile={profile} />
  }
  if (path === '/guide/programs' || path === '/guide/programs/') {
    return <ProgramsGuidePage profile={profile} userId={session?.user.id ?? null} />
  }
  if (path === '/guide/music' || path === '/guide/music/') {
    return <MusicSchoolsPage profile={profile} />
  }
  if (path === '/guide/essays' || path === '/guide/essays/') {
    return <EssaysThatWorkedPage />
  }
  if (path === '/guide/cases' || path === '/guide/cases/') {
    return <AdmitCasesPage />
  }
  const caseId = path.match(/^\/guide\/cases\/(\d+)\/?$/)
  if (caseId) {
    // 개발 전용: ?casetest=in 으로 로그인한 모습 확인
    return <CaseProfilePage id={Number(caseId[1])} loggedIn={!!session || (import.meta.env.DEV && window.location.search.includes('casetest=in'))} />
  }
  if (path === '/guide/scholarships' || path === '/guide/scholarships/') {
    return <CostGuidePage profile={profile} initialTab="sch" /> // 장학금 찾기는 비용·재정지원 가이드의 탭으로 합침
  }
  if (path === '/guide/cost' || path === '/guide/cost/') {
    return <CostGuidePage profile={profile} />
  }
  if (path === '/guide/courses' || path === '/guide/courses/') {
    return <CourseGuidePage profile={profile} userId={session?.user.id ?? null} />
  }
  if (path.startsWith('/major/')) {
    return (
      <MajorRoadmapPage
        majorKey={path.slice('/major/'.length).replace(/\/+$/, '')}
        userId={session?.user.id ?? null}
        profile={profile}
      />
    )
  }
  // F4 → F5: 예전 /board 주소는 내 원서의 지원 학교 탭으로
  if (path === '/board' || path === '/board/') {
    return <Redirect to="/app/colleges" />
  }
  // 리포트·체크리스트 게이트 — 온보딩 미완료 유저 전용 진입점 (완료 유저·게스트는 '/'로)
  if (path === '/report' || path === '/report/') {
    if (session && profile && !isOnboarded(profile)) {
      return <GateFlow userId={session.user.id} profile={profile} onDone={setProfile} />
    }
    return <Redirect to={session && profile ? '/reports/current' : '/'} />
  }
  // 리포트 목록(/reports)과 이번 시즌 리포트(/reports/current) — 첫 화면은 대시보드라 리포트는 따로 엶.
  if (path === '/reports' || path === '/reports/' || path === '/reports/current' || path === '/reports/current/') {
    if (profileErrorScreen) return profileErrorScreen
    if (!session || !profile) return <Redirect to="/" />
    if (!isOnboarded(profile)) return <Redirect to="/report" />
    if (path.startsWith('/reports/current')) {
      if (showGuide) return <Screen><GuideView onBack={() => setShowGuide(false)} /></Screen>
      return (
        <WideScreen>
          <ReportView userId={session.user.id} profile={profile} onLogout={() => logout()} onOpenGuide={() => setShowGuide(true)} />
        </WideScreen>
      )
    }
    return <ReportsListPage userId={session.user.id} profile={profile} />
  }
  // 시즌 체크인 (선택) — 홈의 안내 한 줄이나 리포트 목록에서 들어옴
  if (path === '/checkin' || path === '/checkin/') {
    if (import.meta.env.DEV && window.location.search.includes('checkintest')) return <CheckinFlow userId={DEMO_USER_ID} profile={demoProfile()} prevSeasonLabel="2026-summer" onExit={() => navigate('/')} onDone={() => navigate('/')} />
    if (profileErrorScreen) return profileErrorScreen
    if (!session || !profile || !isOnboarded(profile) || profile.graduated || !prevSeason) return <Redirect to="/" />
    return (
      <CheckinFlow
        userId={session.user.id}
        profile={profile}
        prevSeasonLabel={prevSeason}
        onExit={() => navigate('/')}
        onDone={(updated) => {
          setProfile(updated)
          clearCheckinPending(session.user.id)
          navigate('/')
        }}
      />
    )
  }
  // 설정 — 계정·알림·화면·공유·개인정보·로그아웃·계정 삭제 (로그인 전용)
  if (path === '/settings' || path === '/settings/') {
    // 개발 전용: /settings?settingstest 로 로그인 없이 화면 확인 (저장 안 함, 프로덕션 빌드에서 제거됨)
    if (import.meta.env.DEV && window.location.search.includes('settingstest')) return <DevSettings />
    if (profileErrorScreen) return profileErrorScreen
    if (session && profile) return <SettingsPage userId={session.user.id} email={session.user.email ?? null} profile={profile} onProfileChange={setProfile} />
    return <Redirect to="/" />
  }
  // F3: 마감 캘린더 (로그인 전용)
  if (path === '/targets' || path === '/targets/') {
    if (session && profile) return <TargetsPage userId={session.user.id} profile={profile} />
    return <Redirect to="/" />
  }
  if (path === '/deadlines' || path === '/deadlines/') {
    // 개발 전용: /deadlines?deadlinestest 로 로그인 없이 화면 확인 (예시 학생, 프로덕션 빌드에서 제거됨)
    if (import.meta.env.DEV && window.location.search.includes('deadlinestest')) return <DeadlinesPage userId={DEMO_USER_ID} profile={demoProfile()} />
    if (profileErrorScreen) return profileErrorScreen
    if (session && profile) return <DeadlinesPage userId={session.user.id} profile={profile} />
    return (
      <Screen>
        <div className="py-16 text-center">
          <p className="flex justify-center text-blue-600"><CalendarDays size={40} strokeWidth={1.9} /></p>
          <h1 className="mt-4 text-xl font-bold text-gray-900">{t('마감 캘린더', 'Deadline Calendar')}</h1>
          <p className="mt-3 text-sm text-gray-500">
            {t('로그인하면 목표 학교 기준 마감 캘린더를 바로 볼 수 있어요.', 'Log in to see the deadline calendar for your target schools.')}
          </p>
          <button
            onClick={() => navigate('/')}
            className="mt-6 w-full rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white active:bg-blue-700"
          >
            {t('로그인하러 가기', 'Go log in')}
          </button>
        </div>
      </Screen>
    )
  }
  if (path.startsWith('/schools/')) {
    return (
      <SchoolDetailPage
        slug={(() => { const raw = path.slice('/schools/'.length).replace(/\/+$/, ''); try { return decodeURIComponent(raw).toLowerCase() } catch { return raw.toLowerCase() } })()}
        userId={session?.user.id ?? null}
        profile={profile}
        onProfileChange={setProfile}
      />
    )
  }

  // 위에서 처리하지 않은 주소 = 없는 페이지 (조용히 홈을 보여주지 않고 안내)
  if (path !== '/' && path !== '') return <NotFound />

  // .env 미설정 → 로컬 전용 모드 (온보딩 체험만)
  if (!isSupabaseConfigured) return <OnboardingFlow />
  // 개발 전용: ?obtest 로 로그인 없이 온보딩 화면 확인 (저장 안 함, 프로덕션 빌드에서 제거됨)
  if (import.meta.env.DEV && window.location.search.includes('obtest')) return <OnboardingFlow />
  // 개발 전용: /?hometest 로 설문 전(스텁 프로필) 메인 화면 확인 (예시 기록, 저장 안 함, 프로덕션 빌드에서 제거됨)
  if (import.meta.env.DEV && window.location.search.includes('hometest')) return <DevHomeTest />
  if (import.meta.env.DEV && window.location.search.includes('setuptest')) return <DevSetupTest />
  // 개발 전용: /?dashtest 로 로그인 없이 대시보드(가입자용 모양) 확인 (예시 기록, 저장 안 됨, 프로덕션 빌드에서 제거됨)
  if (import.meta.env.DEV && window.location.search.includes('pickstest')) return <Screen><DevPicksTest /></Screen>
  if (import.meta.env.DEV && window.location.search.includes('dashtest')) return <DevDashTest />
  // 개발 전용: ?rectest 로 추천서 탭 화면 확인 (로그인 없이 — 저장은 실패함, 프로덕션 빌드에서 제거됨)
  if (import.meta.env.DEV && window.location.search.includes('rectest')) return <DevRecTest />
  // 개발 전용: /?deadlinetest 로 로그인 없이 마감 달력 확인 (=12 를 붙이면 12학년·Top 20 기준, 프로덕션 빌드에서 제거됨)
  if (import.meta.env.DEV && window.location.search.includes('deadlinetest')) return <DeadlinesPage userId={DEMO_USER_ID} profile={window.location.search.includes('=12') ? { ...demoProfile(), grad_year: demoProfile().grad_year! - 1, target_mode: 'tier', target_tier: 1 } : demoProfile()} />
  if (import.meta.env.DEV && window.location.search.includes('interesttest')) return <DevInterestTest />
  if (import.meta.env.DEV && window.location.search.includes('planstest')) return <DevPlansTest />
  if (import.meta.env.DEV && window.location.search.includes('guidetest')) return <DevGuideTest />

  if (profileErrorScreen) return profileErrorScreen

  // 로그인 완료 + 프로필 있음인데 새 온보딩 답변이 남아 있음 → 덮어쓸지 물어봄 (묵살하면 새 목표 학교가 반영 안 되는 버그)
  if (session && profile && pendingAnswers && isOnboarded(profile)) {
    const pending = pendingAnswers
    return (
      <Screen>
        <div className="py-12 text-center">
          <p className="flex justify-center text-blue-600"><RefreshCw size={40} strokeWidth={1.9} /></p>
          <h1 className="mt-4 text-xl font-bold text-gray-900">{t('방금 입력한 답변으로 업데이트할까요?', 'Update your profile with the new answers?')}</h1>
          <p className="mt-3 text-sm leading-relaxed text-gray-500">
            {t(`이미 저장된 프로필(${profile.nickname}님)이 있어요. 새 답변으로 바꾸면 목표 학교·전공·성적 정보가 갱신되고, 체크 기록·내 원서 기록은 그대로 유지돼요.`,
               `You already have a saved profile (${profile.nickname}). Updating replaces target schools, major and academics; your checks and application records are kept.`)}
          </p>
          <button
            onClick={async () => {
              const row = answersToRow(pending, profile.nickname ?? '', profile.research_consent)
              try {
                await saveProfile(session.user.id, row)
              } catch {
                alert(t('저장에 실패했어요. 네트워크를 확인하고 다시 시도해 주세요.', 'Save failed. Check your connection and try again.'))
                return
              }
              markSeenGrade(session.user.id, row.grad_year)
              localStorage.removeItem(PENDING_KEY)
              setPendingAnswers(null)
              // reminder_opt_out 등 온보딩 답변에 없는 컬럼은 DB에서 유지되므로 로컬 상태도 기존 값 위에 덮어씀
              setProfile({ ...profile, ...row, user_id: session.user.id })
            }}
            className="mt-6 w-full rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white active:bg-blue-700"
          >
            {t('새 답변으로 업데이트', 'Update with new answers')}
          </button>
          <button
            onClick={() => {
              localStorage.removeItem(PENDING_KEY)
              setPendingAnswers(null)
            }}
            className="mt-3 w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5 font-semibold text-gray-700 active:bg-gray-50"
          >
            {t('기존 프로필 유지', 'Keep current profile')}
          </button>
        </div>
      </Screen>
    )
  }

  // 로그인 완료 + 온보딩 미완료(스텁 프로필) → 기록 중심 메인 홈
  if (session && profile && !isOnboarded(profile)) {
    return <MainHome userId={session.user.id} profile={profile} onProfileChange={setProfile} />
  }

  // 로그인 완료 + 프로필 있음 → 대시보드. 시즌 리포트는 /reports/current
  if (session && profile) {
    return (
      <RolloverGate
        userId={session.user.id}
        profile={profile}
        onProfileChange={setProfile}
        onGraduate={async () => {
          const updated = { ...profile, graduated: true }
          await saveProfile(session.user.id, updated)
          setProfile(updated)
        }}
      >
        {showGuide ? (
          <Screen>
            <GuideView onBack={() => setShowGuide(false)} />
          </Screen>
        ) : (
          <WideScreen>
            <Dashboard userId={session.user.id} profile={profile} onOpenGuide={() => setShowGuide(true)} />
          </WideScreen>
        )}
      </RolloverGate>
    )
  }

  // 로그인 완료 + 프로필 없음 → 닉네임 입력 후 저장 (온보딩 답변은 localStorage에, 없으면 서버 보관분을 가져옴)
  if (session) {
    const pending = loadPending()
    if (!pending && stashChecked !== session.user.id) {
      return <StashFetcher userId={session.user.id} onDone={(answers) => {
        if (answers) {
          localStorage.setItem(PENDING_KEY, JSON.stringify(answers.answers))
          if (answers.research_consent) localStorage.setItem(RESEARCH_CONSENT_KEY, '1')
          setPendingAnswers(answers.answers)
        }
        setStashChecked(session.user.id)
      }} />
    }
    if (!pending) {
      // 답변이 없으면 지원 신분·학년 두 가지만 묻고 바로 시작
      return <StubCreator userId={session.user.id} onDone={setProfile} />
    }
    return (
      <Screen>
        <NicknameStep
          parent={pending.userRole === 'parent'}
          onSubmit={async (nickname) => {
            const consent = localStorage.getItem(RESEARCH_CONSENT_KEY) === '1'
            const row = answersToRow(pending, nickname, consent)
            await saveProfile(session.user.id, row)
            logEvent(session.user.id, 'signup')
            localStorage.removeItem(PENDING_KEY)
            localStorage.removeItem(RESEARCH_CONSENT_KEY)
            // 마운트 시 읽어둔 pendingAnswers 상태도 비워야 저장 직후 '새 답변으로 업데이트할까요?' 화면이 뜨지 않음
            setPendingAnswers(null)
            setProfile({ ...row, user_id: session.user.id })
          }}
        />
      </Screen>
    )
  }

  // 미로그인: 훅 랜딩 (개편 — 리포트 강제 진입 제거, CTA는 구글 로그인 하나)
  if (phase === 'email') {
    return (
      <Screen>
        <button
          onClick={() => setPhase('home')}
          aria-label={t('홈으로', 'Back to home')}
          className="mb-2 rounded-lg p-2 text-gray-500 active:bg-gray-100"
        >
          ←
        </button>
        {pendingAnswers && (
          <p className="mb-4 rounded-xl border-2 border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            <PenLine size={14} strokeWidth={2} className="mr-1 inline -mt-0.5" />{t('예전에 작성해 둔 답변이 있어요 — 로그인하면 이어서 저장돼요.', 'You have saved answers — log in and they will be saved.')}
          </p>
        )}
        <EmailStep />
        <CaseListCard landing className="mt-6" />
      </Screen>
    )
  }
  return <LandingPage onEmailLogin={() => setPhase('email')} />
}
