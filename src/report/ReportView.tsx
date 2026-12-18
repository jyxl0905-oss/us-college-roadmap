import { PageSkeleton } from '../ui/Skeleton'
import { GraduationCap, Flag, Compass, CircleCheck, CalendarDays, ClipboardList, TrendingUp, CalendarPlus, BookOpen, Target, Eye, LayoutDashboard, Bot, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ProfileRow } from '../lib/profile'
import { currentSeason, seasonLabelKo, nextCheckinKo } from '../lib/academics'
import { weakestAxis, axisKo, storyAxisTooltip } from '../lib/score'
import { downloadDocx } from '../lib/report-doc'
import { navigate } from '../lib/router'
import QuickAppPanel from './QuickAppPanel'
import ShareInvite from './ShareInvite'
import { t } from '../i18n'
import { downloadIcs, nextCheckinDate } from '../lib/ics'
import { majorLabel } from '../data/majors'
import RadarChart from './RadarChart'
import { useReadiness } from '../app/ReadinessCard'
import AoBox from './AoBox'
import SchoolCards from './SchoolCards'
import ArtSchoolRecs from '../browse/ArtSchoolRecs'
import MusicSchoolRecs from '../browse/MusicSchoolRecs'
import ChecklistSection from './ChecklistSection'
import { useSeasonReport } from './useSeasonReport'

interface ReportViewProps {
  userId: string
  profile: ProfileRow
  onLogout: () => void
  onOpenGuide: () => void
  demo?: boolean // 체험 모드: 가상 학생, 개인 기록 조회·저장·이벤트 기록 없음 (체크는 화면에서만)
}

// 시즌 리포트 (/reports/current) — 6축·AO 박스·체크리스트·내보내기. 첫 화면은 대시보드(home/Dashboard)로 옮김
export default function ReportView({ userId, profile, onLogout, onOpenGuide, demo = false }: ReportViewProps) {
  const r = useSeasonReport(userId, profile, demo)
  const {
    loading, error, grade, graduated, isIntl, schools, checkedIds, carriedItems, trackedItems, commonItems, intlItems, toggle,
    scores, planned, activePlans, weakest, prescription, appealText, recordBased, doneCount, totalCount, prevPct, nowPct, targetText,
    assignedRounds, roundToPlan,
  } = r
  const [radarOpen, setRadarOpen] = useState(() => { try { return localStorage.getItem('radar_open') === '1' } catch { return false } }) // 6축 차트는 접어 두고, 원서 준비도를 먼저 보여줌
  const readiness = useReadiness(userId, profile) // 데스크톱 내 원서 패널의 '할 일' 표시
  // F1: 학교 상세 CTA(/#school-{id})로 들어오면 해당 카드로 스크롤
  useEffect(() => {
    if (loading) return
    const hash = window.location.hash
    if (!hash.startsWith('#school-')) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.history.replaceState({}, '', window.location.pathname)
  }, [loading])

  if (loading) return <PageSkeleton compact />
  if (error)
    return (
      <div className="mt-20 px-6 text-center">
        <p className="text-sm text-red-600">{t('리포트를 불러오지 못했어요. 네트워크를 확인해 주세요.', 'Couldn’t load your report. Check your connection.')}</p>
        <p className="mt-1 text-[11px] text-gray-400">{error}</p>
        <button onClick={() => window.location.reload()} className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white active:bg-blue-700">{t('다시 시도', 'Try again')}</button>
      </div>
    )

  return (
    <div className="pb-10 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-8">
    <div className="min-w-0">
      <button onClick={() => navigate(demo ? '/demo' : '/reports')} className="no-print mb-3 inline-flex items-center gap-1 text-sm text-gray-500 underline">← {demo ? t('대시보드', 'Dashboard') : t('리포트 목록', 'All reports')}</button>

      {/* 1. 프로필 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{profile.user_role === 'parent' ? t(`${profile.nickname}의 시즌 리포트`, `${profile.nickname}'s season report`) : t(`${profile.nickname}님의 시즌 리포트`, `${profile.nickname}'s season report`)}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {graduated ? <span className="inline-flex items-center gap-1 rounded-full bg-gray-900 px-2 py-0.5 text-[11px] font-semibold text-white"><GraduationCap size={12} strokeWidth={2} />{t('졸업 · 기록 보관', 'Graduated · archive')}</span> : <>{t(`${grade}학년`, `Grade ${grade}`)} · {majorLabel(profile.major_primary ?? 'undecided')} · {seasonLabelKo[currentSeason()]}</>}
            {profile.user_role === 'parent' && <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-violet-50 px-1.5 py-0.5 text-[11px] font-semibold text-violet-700">{t('부모님 계정 · 자녀 기준', 'Parent account')}</span>}
            {profile.school_in_us && <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-500"><Flag size={11} strokeWidth={2} />{t('미국 학교', 'US school')}</span>}
          </p>
          <button
            onClick={() => navigate(`/major/${profile.major_primary ?? 'undecided'}`)}
            className="no-print mt-1.5 inline-flex items-center gap-1 rounded-full border-2 border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 active:bg-blue-100"
          >
            <Compass size={13} strokeWidth={2} />{t('전공 가이드 맵 보기', 'Major guide map')}
          </button>
          {!graduated && (
            <button
              onClick={() => document.getElementById('checklist')?.scrollIntoView({ behavior: 'smooth' })}
              className="no-print ml-1.5 mt-1.5 inline-flex items-center gap-1 rounded-full border-2 border-green-200 bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 active:bg-green-100"
            >
              <CircleCheck size={13} strokeWidth={2} />{t(`체크리스트 ${commonItems.concat(intlItems).filter((i) => checkedIds.has(i.id)).length}/${commonItems.length + intlItems.length}`, `Checklist ${commonItems.concat(intlItems).filter((i) => checkedIds.has(i.id)).length}/${commonItems.length + intlItems.length}`)}
            </button>
          )}
          <p className="mt-0.5 text-xs text-gray-400">{targetText}</p>
        </div>
        {demo ? (
          <button onClick={onLogout} className="no-print shrink-0 text-sm text-gray-400 underline">{t('체험 끝내기', 'Exit demo')}</button>
        ) : (
          <button onClick={() => navigate('/')} className="no-print inline-flex shrink-0 items-center gap-1 text-sm text-gray-400 underline"><LayoutDashboard size={14} strokeWidth={2} />{t('대시보드', 'Dashboard')}</button>
        )}
      </div>

      {/* 내보내기 */}
      <div className="no-print mt-4 flex gap-2">
        <button
          onClick={() => window.print()}
          className="flex-1 rounded-xl border-2 border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-700 active:bg-gray-50"
        >
          {t('PDF로 저장', 'Save as PDF')}
        </button>
        <button
          onClick={() => downloadDocx(profile, scores, trackedItems, checkedIds, schools)}
          className="flex-1 rounded-xl border-2 border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-700 active:bg-gray-50"
        >
          {t('Word(docx)로 저장', 'Save as Word (docx)')}
        </button>
      </div>

      {graduated && (
        <p className="mt-3 rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-600">
          {t('졸업 축하해요! 체크리스트는 닫혔고, 4년 기록(시즌별 리포트·내 원서)은 그대로 보관돼요.', 'Congratulations on graduating! The checklist is closed; your four-year record (season reports, application) stays saved.')}
        </p>
      )}

      {/* 4. 6축 밸런스 + 약한 축 진단 — 차트는 접어 둠(인쇄할 때는 항상 보임) */}
      <div className="print-flat mt-5 rounded-xl border-2 border-gray-200 bg-white px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold text-gray-900">{t('6축 밸런스', '6-axis balance')}</p>
          <button
            onClick={() => { const v = !radarOpen; setRadarOpen(v); try { localStorage.setItem('radar_open', v ? '1' : '0') } catch { /* ignore */ } }}
            aria-expanded={radarOpen}
            className="no-print ml-auto text-xs font-medium text-blue-600 underline"
          >
            {radarOpen ? t('차트 접기', 'Hide chart') : t('차트 보기', 'Show chart')}
          </button>
          {recordBased && (
            <span
              className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-700"
              title={t('자가진단 대신 내 원서(활동·수상) 기록으로 계산됨', 'Computed from your application records instead of self-assessment')}
            >
              <ClipboardList size={11} strokeWidth={2} className="mr-1 inline -mt-0.5" />{t('기록 기반', 'From records')}
            </span>
          )}
        </div>
        <div className={radarOpen ? '' : 'radar-collapsed'}>
        <div className="mt-2">
          <RadarChart scores={scores} planned={planned ?? undefined} />
        </div>
        {planned ? (
          <p className="mt-1 text-xs text-gray-500">
            <span className="text-blue-600">- - -</span> {t(`계획 ${activePlans.length}개 반영 시`, `with ${activePlans.length} plan${activePlans.length > 1 ? 's' : ''} done`)} ·{' '}
            {(() => {
              const w = weakestAxis(planned)
              return `${axisKo[w]} ${scores[w]}→${planned[w]}${w === weakest ? t(' (여전히 가장 약함)', ' (still weakest)') : ''}`
            })()}{' '}
            <button onClick={() => navigate('/app/plans')} className="text-blue-600 underline">{t('계획 수정', 'Edit plans')}</button>
          </p>
        ) : (
          <p className="mt-1 text-xs text-gray-400">
            {t('', 'Add ')}<button onClick={() => navigate('/app/plans')} className="text-blue-600 underline">{t('계획', 'plans')}</button>{t('을 적으면 실행 시 모양이 점선으로 보여요', ' to see the shape you’d reach as a dashed line')}
          </p>
        )}
        {recordBased && (
          <p className="mt-1 text-[11px] text-gray-400">
            {t('대표 활동·리더십·교외 인정 축은 자가진단 대신 내 원서 기록으로 계산됐어요.', 'Spike, leadership and validation are computed from your records instead of self-assessment.')}
          </p>
        )}
        </div>
        <p className="mt-2 rounded-lg bg-blue-50 px-3 py-2.5 text-sm text-blue-900">
          <strong>{axisKo[weakest]}</strong>{' '}
          {weakest === 'story' ? t('축은 아직 채워지는 중이에요.', 'axis is still filling in.') : t('축이 가장 약해요.', 'axis is your weakest.')} {prescription}
        </p>
        <details className="mt-2 text-xs text-gray-400">
          <summary className="cursor-pointer select-none">{t("ⓘ '스토리 준비' 축이란?", 'ⓘ What is the “Story” axis?')}</summary>
          <p className="mt-1 leading-relaxed text-gray-500">{storyAxisTooltip()}</p>
        </details>
        {appealText && (
          <p className="mt-2 rounded-lg bg-green-50 px-3 py-2.5 text-sm text-green-900">
            <strong>{t('어필 전략', 'Appeal strategy')}</strong> — {appealText}
          </p>
        )}
      </div>


      {/* 2. AO 박스 */}
      <div className="mt-5">
        <AoBox grade={grade} />
      </div>

      {/* 3. 시즌 진행률 (+지난 시즌 대비) */}
      {totalCount > 0 && (
        <div className="print-flat mt-5 rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5">
          <div className="flex items-baseline justify-between">
            <p className="font-semibold text-gray-900">{t('이번 시즌 진행률', 'This season’s progress')}</p>
            <p className="text-sm font-medium text-blue-700">
              {doneCount} / {totalCount}
            </p>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${nowPct}%` }}
            />
          </div>
          {prevPct !== null && (
            <p className="mt-2 text-xs text-gray-500">
              {t('지난 시즌', 'Last season')} {prevPct}% → {t('이번 시즌', 'this season')} {nowPct}%{' '}
              {nowPct >= prevPct ? <TrendingUp size={14} strokeWidth={2} className="inline -mt-0.5 text-green-600" /> : t('— 다시 속도를 내볼까요?', '— time to pick up the pace?')}
            </p>
          )}
        </div>
      )}

      {/* 이월된 항목 */}
      {!graduated && carriedItems.length > 0 && (
        <div className="mt-5">
          <h2 className="font-semibold text-gray-900">{t('지난 시즌에서 이월된 항목', 'Carried over from last season')}</h2>
          <div className="mt-3">
            <ChecklistSection items={carriedItems} checkedIds={checkedIds} onToggle={toggle} />
          </div>
        </div>
      )}

      {/* 6. 이번 시즌 체크리스트 (졸업 모드에서는 숨김) */}
      {!graduated && <div id="checklist" className="mt-5 scroll-mt-16">
        <h2 className="font-semibold text-gray-900">{t('이번 시즌 체크리스트', 'This season’s checklist')}</h2>
        {commonItems.length === 0 && (
          <p className="mt-3 text-sm text-gray-400">{t('이번 시즌 공통 항목이 아직 없어요.', 'No common items this season yet.')}</p>
        )}
        <div className="mt-3">
          <ChecklistSection items={commonItems} checkedIds={checkedIds} onToggle={toggle} />
        </div>
      </div>}

      {/* 7. 국제학생 섹션 */}
      {!graduated && isIntl && intlItems.length > 0 && (
        <div className="mt-5">
          <h2 className="font-semibold text-gray-900">{t('국제학생 체크 (International)', 'International student checks')}</h2>
          <div className="mt-3">
            <ChecklistSection items={intlItems} checkedIds={checkedIds} onToggle={toggle} />
          </div>
        </div>
      )}


      {/* 창작 계열 전공: 미술·디자인 전문학교 추천 (화면 전용) */}
      <ArtSchoolRecs profile={profile} className="mt-5" />
      <MusicSchoolRecs profile={profile} className="mt-3" />

      {/* 5. 목표 학교 — 화면에서는 상단 바 [목표 학교] 페이지로 이동, PDF 인쇄에만 포함 */}
      {schools.length > 0 && (
        <div className="hidden print:block mt-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-semibold text-gray-900">{t('목표 학교', 'Target schools')}</h2>
            <div className="no-print flex gap-3 text-sm">
              {schools.length >= 2 && (
                <button
                  onClick={() => navigate(`/compare?ids=${schools.map((s) => s.id).join(',')}`)}
                  className="text-blue-600"
                >
                  {t('비교하기', 'Compare')}
                </button>
              )}
              <button onClick={() => navigate('/schools')} className="text-blue-600">
                {t('둘러보기 →', 'Browse →')}
              </button>
            </div>
          </div>
          <div className="mt-3">
            <SchoolCards
              schools={schools}
              satBand={profile.sat_status === 'taken' ? profile.sat_band : null}
              majorPrimary={profile.major_primary}
              aidStatus={profile.applicant_status === 'domestic' ? 'domestic' : 'intl'}
            />
          </div>
        </div>
      )}

      {/* 확인 필요 안내 */}
      {(profile.school_accredited === 'unknown' || profile.applicant_status === 'unknown' || (isIntl && profile.toefl_status === 'exempt')) && (
        <div className="mt-5 flex flex-col gap-2">
          {isIntl && profile.toefl_status === 'exempt' && (
            <div className="rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-3">
              <p className="font-medium text-amber-900">{t('TOEFL 면제 — 목표 학교별 기준 확인하기', 'TOEFL waiver — check each target school’s rule')}</p>
              <p className="mt-0.5 text-sm text-amber-700">
                {t('면제 기준(영어 수업 학교 재학 연수·SAT 영어 점수 등)은 학교마다 달라요. 목표 학교 공식 입학처 페이지에서 내가 해당되는지 확인하고, 아니면 응시 계획을 세우세요.', 'Waiver rules (years at an English-medium school, SAT EBRW, etc.) differ by school. Check each target school’s official admissions page; if you don’t qualify, plan to take the test.')}
              </p>
            </div>
          )}
          {profile.school_accredited === 'unknown' && (
            <div className="rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-3">
              <p className="font-medium text-amber-900">{t('학교 국제 인증(WASC·Cognia) 확인하기', 'Check your school’s accreditation (WASC/Cognia)')}</p>
              <p className="mt-0.5 text-sm text-amber-700">
                {t('성적표 인정에 중요해요. 학교 행정실이나 홈페이지에서 확인해 보세요.', 'It affects how your transcript is read. Ask the school office or check its website.')}
              </p>
            </div>
          )}
          {profile.applicant_status === 'unknown' && (
            <div className="rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-3">
              <p className="font-medium text-amber-900">{t('지원 신분(국제학생 여부) 확인하기', 'Confirm your applicant status')}</p>
              <p className="mt-0.5 text-sm text-amber-700">
                {t('시민권·영주권 여부에 따라 준비 항목이 달라져요. 지금은 국제학생 기준이에요.', 'Citizenship/residency changes what you prepare. We’re assuming international for now.')}
              </p>
            </div>
          )}
        </div>
      )}

      {/* 하단: 친구 공유만 — 내 원서·마감·기본기는 상단 바와 바로 가기로 이동 */}
      {!demo && (<>
      <div className="no-print mt-8 flex flex-col gap-2">
        <ShareInvite userId={userId} className="w-full rounded-xl border-2 border-green-200 bg-green-50 px-4 py-3 text-left font-medium text-green-800 active:bg-green-100" />
      </div>

      {/* 리마인더: 캘린더 파일 (알림 이메일 켜고 끄기는 설정으로 이동) */}
      <div className="no-print mt-6">
        <button
          onClick={() => {
            const events = [
              { title: t('미국 대입 로드맵 — 새 시즌', 'US College Roadmap — new season'), date: nextCheckinDate(), description: t('새 시즌 체크리스트 확인', 'Check your new season checklist') + ': https://uscollegeroadmap.com' },
              ...assignedRounds
                .filter((a) => a.student_deadline)
                .map((a) => {
                  const s = schools.find((x) => x.id === a.school_id)
                  const roundLabel = a.round ? (roundToPlan[a.round] ?? a.round.toUpperCase()) : ''
                  return {
                    title: t(`${s?.name ?? '학교'} ${roundLabel} 마감 (내가 입력한 날짜)`, `${s?.name ?? 'School'} ${roundLabel} deadline (entered by me)`),
                    date: a.student_deadline as string,
                    description: t('공식 페이지에서 최종 확인하세요', 'Confirm on the official page') + (s?.deadlines_source_url ? `: ${s.deadlines_source_url}` : ''),
                  }
                }),
            ]
            downloadIcs('us-college-roadmap.ics', events)
          }}
          className="w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 active:bg-gray-50"
        >
          <CalendarPlus size={15} strokeWidth={2} className="mr-1.5 inline -mt-0.5" />{t('폰 캘린더에 추가 (.ics) — 다음 시즌', 'Add to calendar (.ics) — next season')}{assignedRounds.some((a) => a.student_deadline) ? t(' + 내가 입력한 마감일', ' + my entered deadlines') : ''}
        </button>
        <button onClick={() => navigate('/settings')} className="mt-2 w-full text-center text-xs text-gray-400 underline">
          {t('알림 이메일·공유 링크·계정은 설정에서 관리해요', 'Manage reminder emails, share links and your account in Settings')}
        </button>
      </div>
      </>)}
      {demo && <DemoCta className="no-print mt-8" />}

      {/* 8. 푸터 */}
      <div className="mt-8 border-t border-gray-200 pt-4 text-center text-xs text-gray-400">
        <p>
          {t('미국 대입 로드맵', 'US College Roadmap')} · {t('전 기능 무료 · 광고 없음', 'Everything free · no ads')} · uscollegeroadmap.com ·{' '}
          <button onClick={onOpenGuide} className="no-print underline"><BookOpen size={12} strokeWidth={2} className="mr-1 inline -mt-0.5" />{t('기본기·용어집', 'Basics · glossary')}</button>
        </p>
        <p className="mt-1">
          {t('다음 시즌', 'Next season')}: <strong className="text-gray-500">{nextCheckinKo()}</strong>
        </p>
      </div>
    </div>

    {/* 데스크톱 사이드 패널 — 리포트 옆에서 내 원서를 바로 (모바일은 기존 흐름 그대로) */}
    {demo ? (
      <aside className="no-print hidden lg:sticky lg:top-28 lg:block"><DemoCta /></aside>
    ) : (
    <aside className="no-print hidden lg:sticky lg:top-16 lg:block">
      <QuickAppPanel userId={userId} todo={graduated ? null : readiness} />
      <div className="mt-3 rounded-2xl border border-gray-100 bg-white p-4 text-sm">
        <p className="font-semibold text-gray-900">{t('바로 가기', 'Shortcuts')}</p>
        <div className="mt-2 flex flex-col gap-1.5">
          <button data-shortcut-ai onClick={() => navigate('/guide/ai')} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-gray-700 hover:bg-gray-50"><Bot size={16} strokeWidth={2} className="shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{t('AI 컨설턴트 자료', 'AI counselor kit')}</span>
                  <span className="block truncate text-[11px] font-normal text-gray-400">{t('ChatGPT·Claude에 넣어 쓰기', 'For ChatGPT and Claude')}</span>
                </span>
                <span data-shortcut-badge className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full bg-blue-600 px-2 py-[3px] text-[10.5px] font-semibold leading-none text-white shadow-sm"><Star size={9} strokeWidth={0} fill="currentColor" aria-hidden="true" />{t('추천', 'Pick')}</span>
              </button>
          {!graduated && (
            <button onClick={() => document.getElementById('checklist')?.scrollIntoView({ behavior: 'smooth' })} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-gray-700 hover:bg-gray-50">
              <CircleCheck size={16} strokeWidth={2} />{t('이번 시즌 체크리스트', 'This season’s checklist')} <span className="text-xs text-gray-400">{commonItems.concat(intlItems).filter((i) => checkedIds.has(i.id)).length}/{commonItems.length + intlItems.length}</span>
            </button>
          )}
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
  )
}

// 체험 모드 안내 — 가입(구글 로그인)은 첫 화면 버튼으로
function DemoCta({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-2xl border-2 border-blue-200 bg-blue-50 p-4 ${className}`}>
      <p className="flex items-center gap-1.5 font-semibold text-gray-900"><Eye size={18} strokeWidth={2} />{t('예시 학생의 리포트였어요', 'That was a sample student’s report')}</p>
      <p className="mt-1 text-sm leading-relaxed text-gray-600">
        {t('가입하면 내 학년·전공·목표 학교로 이 리포트가 만들어지고, 체크·활동·에세이 기록이 저장돼요. 전 기능 무료예요.', 'Sign up and this report is built from your own grade, major and target schools, with your checks, activities and essays saved. Everything is free.')}
      </p>
      <button onClick={() => navigate('/')} className="mt-3 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white active:bg-blue-700">
        {t('내 리포트 만들기 (무료)', 'Make my report (free)')}
      </button>
    </div>
  )
}
