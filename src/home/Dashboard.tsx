import { useEffect, useState, useRef, type CSSProperties } from 'react'
import { BarChart3, BookOpen, CalendarDays, ChevronRight, CircleCheck, ClipboardList, Compass, Eye, Flag, GraduationCap, Settings, Target, Bot, Star } from 'lucide-react'
import { PageSkeleton } from '../ui/Skeleton'
import type { ProfileRow } from '../lib/profile'
import { supabase } from '../lib/supabase'
import { navigate } from '../lib/router'
import { t } from '../i18n'
import { currentSeason, seasonLabelKo, nextCheckinKo, timingLabel } from '../lib/academics'
import { axisKo, satBandMid } from '../lib/score'
import { majorLabel } from '../data/majors'
import { checkIsAdmin } from '../lib/admin'
import { logEvent } from '../lib/analytics'
import { loadAppRecords, bestSat, type AppRecords } from '../app/appData'
import ReadinessCard, { useReadiness } from '../app/ReadinessCard'
import DashboardStats from '../app/DashboardStats'
import AiKitNotice from '../guide/AiKitNotice'
import CaseNotice from '../cases/CaseNotice'
import MajorNudge from './MajorNudge'
import CaseListCard from '../cases/CaseListCard'
import InstallPrompt from '../report/InstallPrompt'
import MustDoCard from '../report/MustDoCard'
import OutcomeSurvey from '../report/OutcomeSurvey'
import QuickAppPanel from '../report/QuickAppPanel'
import ShareInvite from '../report/ShareInvite'
import SchoolLogo from '../browse/SchoolLogo'
import { useSeasonReport } from '../report/useSeasonReport'
import TargetSchoolRows from './TargetSchoolRows'
import CheckinHint from '../checkin/CheckinHint'

interface DashboardProps {
  userId: string
  profile: ProfileRow
  onOpenGuide: () => void
  demo?: boolean // 체험 모드: 가상 학생, 저장·기록 없음
}

// 넓은 화면의 세로 칸 나눔: 원서 준비도(조금 넓게) | 목표 학교 | 내 원서·바로 가기
const COLS = 'lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_280px]'

// 로그인 후 첫 화면 — 대시보드. 원서 준비도 · 지금 성적과 시험 · 목표 학교 · 이번 시즌 리포트 한 줄.
// 시즌 리포트 본문(6축·체크리스트·내보내기)은 /reports/current, 지난 시즌은 /reports
export default function Dashboard({ userId, profile, onOpenGuide, demo = false }: DashboardProps) {
  const r = useSeasonReport(userId, profile, demo)
  const [rec, setRec] = useState<AppRecords | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const readiness = useReadiness(userId, profile, rec)
  // 원서 준비도의 '항목별 진행'을 펼치면 그 칸만 길어지게 — 펼치기 직전 높이를 기억해 옆 칸은 그 높이에 머묾 (null = 접힘, 세 칸 같은 높이)
  const topRow = useRef<HTMLDivElement>(null)
  const [rowH, setRowH] = useState<number | null>(null)
  const openCards = useRef(new Set<string>()) // 지금 펼쳐진 칸 (원서 준비도 / 목표 학교)
  const onExpand = (key: string) => (open: boolean, height?: number) => {
    const was = openCards.current.size > 0
    if (open) openCards.current.add(key); else openCards.current.delete(key)
    if (open && !was) setRowH(height ?? (topRow.current?.firstElementChild as HTMLElement | null)?.offsetHeight ?? null)
    else if (openCards.current.size === 0) setRowH(null)
  }

  useEffect(() => { loadAppRecords(userId).then(setRec).catch(() => { /* 전역 안내 띠가 표시함 */ }) }, [userId])
  // 첫 화면 방문 기록 — 예전 리포트 첫 화면과 같은 이벤트 이름을 이어 씀(운영 통계가 끊기지 않게)
  useEffect(() => { if (!demo) logEvent(userId, 'report_view') }, [userId, demo])
  useEffect(() => { if (!demo) supabase?.auth.getUser().then(({ data }) => checkIsAdmin(data.user?.id)).then(setIsAdmin) }, [demo])

  if (r.loading) return <PageSkeleton compact />
  if (r.error)
    return (
      <div className="mt-20 px-6 text-center">
        <p className="text-sm text-red-600">{t('화면을 불러오지 못했어요. 네트워크를 확인해 주세요.', 'Couldn’t load this screen. Check your connection.')}</p>
        <p className="mt-1 text-[11px] text-gray-400">{r.error}</p>
        <button onClick={() => window.location.reload()} className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white active:bg-blue-700">{t('다시 시도', 'Try again')}</button>
      </div>
    )

  const { grade, graduated, schools } = r
  const parent = profile.user_role === 'parent'
  // 결과 설문: 졸업 모드이거나, 12학년 3~7월(결과 발표 이후)
  const month = new Date().getMonth() + 1
  const showSurvey = graduated || (grade === 12 && month >= 3 && month <= 7)

  // 내 SAT: 적어 둔 가장 높은 점수, 없으면 설문에서 고른 구간의 가운데 값
  const best = rec ? bestSat(rec.tests) : null
  const bandSat = profile.sat_status === 'taken' && profile.sat_band ? (satBandMid[profile.sat_band] ?? null) : null
  const mySat = best?.total != null ? Number(best.total) : bandSat
  const rounds: Record<number, string> = {}
  for (const a of r.assignedRounds) if (a.round) rounds[a.school_id] = r.roundToPlan[a.round] ?? a.round.toUpperCase()

  const todo = r.trackedItems.filter((i) => !r.checkedIds.has(i.id)).slice(0, 3)
  const seasonName = seasonLabelKo[currentSeason()]

  return (
    <div className="pb-10">
        {/* 폰·태블릿에서는 바로 아래 '실제 합격 사례' 로고 칸과 겹쳐서 넓은 화면에서만 */}
        {!demo && <div className="hidden lg:block"><CaseNotice className="mb-4" /></div>}
        {/* 헤더 */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-gray-900">{parent ? t(`${profile.nickname}의 대시보드`, `${profile.nickname}'s dashboard`) : t(`${profile.nickname}님의 대시보드`, `${profile.nickname}'s dashboard`)}</h1>
            <p className="mt-1 text-sm text-gray-500">
              {graduated ? <span className="inline-flex items-center gap-1 rounded-full bg-gray-900 px-2 py-0.5 text-[11px] font-semibold text-white"><GraduationCap size={12} strokeWidth={2} />{t('졸업 · 기록 보관', 'Graduated · archive')}</span> : <>{t(`${grade}학년`, `Grade ${grade}`)} · {majorLabel(profile.major_primary ?? 'undecided')} · {seasonName}</>}
              {parent && <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-violet-50 px-1.5 py-0.5 text-[11px] font-semibold text-violet-700">{t('부모님 계정 · 자녀 기준', 'Parent account')}</span>}
              {profile.school_in_us && <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-500"><Flag size={11} strokeWidth={2} />{t('미국 학교', 'US school')}</span>}
            </p>
          </div>
          {demo ? (
            <button onClick={() => navigate('/')} className="shrink-0 text-sm text-gray-400 underline">{t('체험 끝내기', 'Exit demo')}</button>
          ) : (
            <button onClick={() => navigate('/settings')} className="inline-flex shrink-0 items-center gap-1 text-sm text-gray-400 underline"><Settings size={14} strokeWidth={2} />{t('설정', 'Settings')}</button>
          )}
        </div>

        {/* 희망 전공을 아직 안 골랐으면 한 줄 알림 — 그 자리에서 바로 고름 */}
        {!demo && <MajorNudge userId={userId} profile={profile} className="mt-4" />}

        {/* 맨 위 줄: 원서 준비도 · 목표 학교 · (넓은 화면) 내 원서 — 같은 높이의 낮은 칸 세 개. 아래 줄(본문 | 바로 가기)도 같은 세로 칸 나눔을 써서 세로선이 맞음. 폰에서는 위아래로(내 원서는 아래 탭 줄) */}
        <div ref={topRow} data-dash-top style={rowH != null ? ({ '--row-h': `${rowH}px` } as CSSProperties) : undefined} className={`mt-4 grid gap-4 ${demo ? 'lg:grid-cols-2' : COLS} ${rowH != null ? 'lg:items-start lg:[&>*]:min-h-[var(--row-h)]' : ''}`}>
          {!graduated && (readiness ? <ReadinessCard r={readiness} intro={!demo} compact onToggle={onExpand('ready')} /> : <div className="min-h-48 animate-pulse rounded-2xl bg-gray-100" />)}
          {/* 폰·태블릿: 오른쪽 '바로 가기' 칸이 없으므로, 자주 가는 네 곳을 엄지로 누르기 좋은 한 줄로 */}
          {!demo && (
            <div data-dash-quick className="grid grid-cols-4 gap-2 lg:hidden">
              {([
                ['/reports/current', CircleCheck, t('체크리스트', 'Checklist'), !graduated && r.totalCount > 0 ? `${r.doneCount}/${r.totalCount}` : null],
                ['/deadlines', CalendarDays, t('마감 캘린더', 'Deadlines'), null],
                [`/major/${profile.major_primary ?? 'undecided'}`, Compass, t('전공 가이드', 'Major guide'), null],
                ['/guide/ai', Bot, t('AI 자료', 'AI kit'), null],
              ] as [string, typeof Bot, string, string | null][]).map(([path, Icon, label, badge]) => (
                <button key={path} onClick={() => navigate(path)} className="relative flex flex-col items-center gap-1.5 rounded-2xl border-2 border-gray-200 bg-white px-1 py-3 text-xs font-semibold text-gray-700 active:bg-gray-50">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Icon size={19} strokeWidth={1.9} /></span>
                  <span className="text-center leading-tight">{label}</span>
                  {badge && <span className="absolute right-1.5 top-1.5 rounded-full bg-gray-900 px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums text-white">{badge}</span>}
                </button>
              ))}
            </div>
          )}
          <TargetSchoolRows schools={schools} profile={profile} mySat={mySat} satExact={best?.total != null} rounds={rounds} onToggle={onExpand('targets')} className={`min-w-0 ${graduated ? 'lg:col-span-2' : ''}`} />
          {!demo && <div data-dash-app className="hidden lg:flex lg:flex-col lg:gap-3"><CaseListCard /><QuickAppPanel userId={userId} todo={graduated ? null : readiness} className="flex-1" compact /></div>}
        </div>
      {/* 아래쪽: 왼쪽에 본문, 오른쪽에 바로 가기 칸. 본문 첫 칸의 위 여백은 없애서 오른쪽 칸과 윗선을 맞춤 */}
      <div className={`mt-5 lg:grid lg:items-start ${demo ? 'lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8' : `${COLS} lg:gap-4`}`}>
      <div className={`min-w-0 [&>*:first-child]:mt-0 ${demo ? '' : 'lg:col-span-2'}`}>
        {/* 폰에서는 성적·리포트 아래로 내림 (첫 화면은 준비도·바로 가기·목표 학교) */}
        {!demo && <div className="hidden lg:block"><AiKitNotice className="mt-4" /></div>}
        {!demo && <InstallPrompt />}

        {/* 11학년 봄~12학년 '꼭 체크' 마일스톤 */}
        {!demo && !graduated && (grade === 12 || (grade === 11 && currentSeason() !== 'fall')) && <MustDoCard userId={userId} grade={grade} />}
        {showSurvey && !demo && <div className="mt-4"><OutcomeSurvey userId={userId} profile={profile} /></div>}
        {graduated && (
          <p className="mt-3 rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-600">
            {t('졸업 축하해요! 체크리스트는 닫혔고, 4년 기록(시즌별 리포트·내 원서)은 그대로 보관돼요.', 'Congratulations on graduating! The checklist is closed; your four-year record (season reports, application) stays saved.')}
          </p>
        )}

        {/* 12학년 가을 — 다가오는 마감 */}
        {grade === 12 && currentSeason() === 'fall' && r.upcomingDeadlines.length > 0 && (
          <div className="mt-4 rounded-xl border-2 border-red-200 bg-red-50 px-4 py-3.5">
            <div className="flex items-baseline justify-between">
              <p className="flex items-center gap-1.5 font-semibold text-red-900"><CalendarDays size={18} strokeWidth={2} />{t('다가오는 마감', 'Upcoming deadlines')}</p>
              <button onClick={() => navigate('/deadlines')} className="text-sm text-red-700 underline">{t('전체 보기', 'See all')}</button>
            </div>
            <div className="mt-2 flex flex-col gap-1">
              {r.upcomingDeadlines.map((e, i) => (
                <p key={i} className="flex items-center gap-2 text-sm text-red-900">
                  <SchoolLogo schoolId={e.school.id} name={e.school.name} size={20} />
                  <span><span className="font-medium">{e.school.name}</span> — {e.plan} · {timingLabel(e.timing) ?? t('시기 미공개', 'timing not published')}</span>
                </p>
              ))}
            </div>
            <p className="mt-2 text-xs text-red-700">{t('마감일은 매년 변동될 수 있어요 — 지원 전 공식 페이지에서 최종 확인하세요.', 'Deadlines can change each year — confirm on the official page before applying.')}</p>
          </div>
        )}

        {/* 지금 성적 · 시험 */}
        <section data-dash-scores className="mt-6">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="flex items-center gap-1.5 font-semibold text-gray-900"><BarChart3 size={17} strokeWidth={2} />{t('지금 성적 · 시험', 'Grades & tests now')}</h2>
            <button onClick={() => navigate('/app')} className="text-sm font-medium text-blue-600">{t('내 원서 →', 'My App →')}</button>
          </div>
          {rec ? <DashboardStats rec={rec} profile={profile} /> : <div className="mt-4 h-40 animate-pulse rounded-xl bg-gray-100" />}
        </section>

        {/* 이번 시즌 리포트 */}
        <section data-dash-report className="mt-6">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="flex items-center gap-1.5 font-semibold text-gray-900"><ClipboardList size={17} strokeWidth={2} />{t('시즌 리포트', 'Season report')}</h2>
            <button onClick={() => navigate('/reports')} className="text-sm font-medium text-blue-600">{t('리포트 목록 →', 'All reports →')}</button>
          </div>
          <button onClick={() => navigate('/reports/current')} className="mt-3 block w-full rounded-2xl border-2 border-gray-200 bg-white px-4 py-3.5 text-left active:bg-gray-50">
            <span className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-gray-900">{t('이번 시즌 리포트', 'This season’s report')}<span className="ml-1.5 text-xs font-medium text-gray-400">{seasonName}</span></span>
              <ChevronRight size={18} className="shrink-0 text-gray-400" />
            </span>
            {!graduated && r.totalCount > 0 && (
              <>
                <span className="mt-2 flex items-center gap-2">
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${r.nowPct}%` }} /></span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-blue-700">{t('체크리스트', 'Checklist')} {r.doneCount}/{r.totalCount}</span>
                </span>
                {todo.length > 0 && (
                  <span className="mt-2.5 flex flex-col gap-1">
                    {todo.map((i) => (
                      <span key={i.id} className="flex items-start gap-1.5 text-sm text-gray-700"><CircleCheck size={15} strokeWidth={2} className="mt-0.5 shrink-0 text-gray-300" /><span className="min-w-0">{i.title}</span></span>
                    ))}
                  </span>
                )}
              </>
            )}
            <span className="mt-2.5 block text-xs text-gray-500">{t(`6축 밸런스 · 가장 약한 축: ${axisKo[r.weakest]} · AO가 지금 보는 것 · PDF/Word 저장`, `6-axis balance · weakest: ${axisKo[r.weakest]} · what AOs look at now · PDF/Word export`)}</span>
          </button>
          {!demo && !graduated && <CheckinHint userId={userId} />}
        </section>

        {demo && <DemoCta className="mt-6" />}

        {/* 폰·태블릿: 합격 사례·AI 자료 안내는 내 기록 아래에 */}
        {!demo && <CaseListCard className="mt-6 lg:hidden" />}
        {!demo && <div className="lg:hidden"><AiKitNotice className="mt-4" /></div>}

        {/* 푸터 */}
        <div className="mt-8 border-t border-gray-200 pt-4 text-center text-xs text-gray-400">
          <p>
            {t('미국 대입 로드맵', 'US College Roadmap')} · {t('전 기능 무료 · 광고 없음', 'Everything free · no ads')} ·{' '}
            <button onClick={onOpenGuide} className="underline"><BookOpen size={12} strokeWidth={2} className="mr-1 inline -mt-0.5" />{t('기본기·용어집', 'Basics · glossary')}</button>
          </p>
          <p className="mt-1">{t('다음 시즌', 'Next season')}: <strong className="text-gray-500">{nextCheckinKo()}</strong></p>
          {isAdmin && (
            <button onClick={() => navigate('/admin')} className="mt-3 inline-flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-600 active:bg-gray-100">
              <BarChart3 size={13} strokeWidth={2} />{t('운영 통계 보기', 'Admin stats')}
            </button>
          )}
        </div>
      </div>

      {/* 넓은 화면 오른쪽 칸 — 바로 가기 (내 원서 칸은 맨 위 줄로 올라감) */}
      {demo ? (
        <aside className="hidden lg:sticky lg:top-28 lg:block"><DemoCta /></aside>
      ) : (
        <aside className="hidden lg:sticky lg:top-16 lg:block">
          <div data-dash-shortcuts className="rounded-2xl border border-gray-100 bg-white p-4 text-sm">
            <p className="font-semibold text-gray-900">{t('바로 가기', 'Shortcuts')}</p>
            <div className="mt-2 flex flex-col gap-1.5">
              <button data-shortcut-ai onClick={() => navigate('/guide/ai')} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-gray-700 hover:bg-gray-50"><Bot size={16} strokeWidth={2} className="shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{t('AI 컨설턴트 자료', 'AI counselor kit')}</span>
                  <span className="block truncate text-[11px] font-normal text-gray-400">{t('ChatGPT·Claude에 넣어 쓰기', 'For ChatGPT and Claude')}</span>
                </span>
                <span data-shortcut-badge className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full bg-blue-600 px-2 py-[3px] text-[10.5px] font-semibold leading-none text-white shadow-sm"><Star size={9} strokeWidth={0} fill="currentColor" aria-hidden="true" />{t('추천', 'Pick')}</span>
              </button>
              <button onClick={() => navigate('/reports/current')} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-gray-700 hover:bg-gray-50"><CircleCheck size={16} strokeWidth={2} />{t('이번 시즌 체크리스트', 'This season’s checklist')}{!graduated && <span className="text-xs text-gray-400">{r.doneCount}/{r.totalCount}</span>}</button>
              <button onClick={() => navigate('/targets')} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-gray-700 hover:bg-gray-50"><Target size={16} strokeWidth={2} />{t('목표 학교 · 재정지원 순위', 'Targets · aid ranking')}</button>
              <button onClick={() => navigate('/deadlines')} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-gray-700 hover:bg-gray-50"><CalendarDays size={16} strokeWidth={2} />{t('마감 캘린더', 'Deadline calendar')}</button>
              <button onClick={() => navigate(`/major/${profile.major_primary ?? 'undecided'}`)} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-gray-700 hover:bg-gray-50"><Compass size={16} strokeWidth={2} />{t('전공 가이드 맵', 'Major guide map')}</button>
              <button onClick={onOpenGuide} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-gray-700 hover:bg-gray-50"><BookOpen size={16} strokeWidth={2} />{t('입시 기본기 · 용어집', 'Basics · glossary')}</button>
            </div>
            <ShareInvite userId={userId} className="mt-2 w-full rounded-lg bg-green-50 px-2 py-1.5 text-left text-sm font-medium text-green-800 hover:bg-green-100" />
            <p className="mt-3 border-t border-gray-100 pt-2 text-xs text-gray-400">{t('다음 시즌', 'Next season')}: {nextCheckinKo()}</p>
          </div>
        </aside>
      )}
      </div>
    </div>
  )
}

// 체험 모드 안내 — 가입(구글 로그인)은 첫 화면 버튼으로
function DemoCta({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-2xl border-2 border-blue-200 bg-blue-50 p-4 ${className}`}>
      <p className="flex items-center gap-1.5 font-semibold text-gray-900"><Eye size={18} strokeWidth={2} />{t('예시 학생의 대시보드예요', 'This is a sample student’s dashboard')}</p>
      <p className="mt-1 text-sm leading-relaxed text-gray-600">
        {t('가입하면 내 학년·전공·목표 학교로 이 화면이 만들어지고, 체크·활동·에세이 기록이 저장돼요. 전 기능 무료예요.', 'Sign up and this screen is built from your own grade, major and target schools, with your checks, activities and essays saved. Everything is free.')}
      </p>
      <button onClick={() => navigate('/')} className="mt-3 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white active:bg-blue-700">
        {t('내 것 만들기 (무료)', 'Make mine (free)')}
      </button>
    </div>
  )
}
