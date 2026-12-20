import AiSchoolPicks from './AiSchoolPicks'
import GradePosition from './GradePosition'
import { PageSkeleton } from '../ui/Skeleton'
import { Target, Search, Scale, MapIcon, ClipboardList } from 'lucide-react'
import { tierSchoolsQuery } from '../lib/tierSchools'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { navigate } from '../lib/router'
import { t, localizeRows } from '../i18n'
import type { ProfileRow } from '../lib/profile'
import type { School } from '../lib/types'
import { tierLabels } from '../onboarding/labels'
import SchoolCards from './SchoolCards'
import TargetTestWeight from './TargetTestWeight'
import ArtSchoolRecs from '../browse/ArtSchoolRecs'
import MusicSchoolRecs from '../browse/MusicSchoolRecs'
import AidRanking from './AidRanking'
import SatSubmitHelper from './SatSubmitHelper'
import { useMine } from '../lib/useMine'
import { TargetPolicyCard } from '../board/PolicyDigest'

// 목표 학교 전용 페이지 — 상단 바에서 바로 진입 (리포트 스크롤 없이). 카드 내용은 리포트의 목표 학교 섹션과 동일
export default function TargetsPage({ userId, profile }: { userId: string; profile: ProfileRow }) {
  const [schools, setSchools] = useState<School[] | null>(null)
  const mine = useMine(userId, profile)
  // 탭 3개: 학교 카드 / 재정지원 순위 / SAT 제출 판단. 분류(Reach 등)·원서 준비물·원서 비용은 내 원서 → 지원 표로 합침
  // 폰에는 네 번째 탭 '내 위치·준비'가 더 있음: 성적으로 본 내 위치·AI 추천·학교마다 다른 점·바로가기를 한 탭에 모아, 첫 화면에 학교 카드가 바로 보이게 함 (넓은 화면은 예전처럼 위에 늘 보임)
  type Tab = 'cards' | 'aid' | 'sat' | 'more'
  const [tab, setTab] = useState<Tab>(() => { const q = new URLSearchParams(window.location.search).get('tab'); return q === 'aid' || q === 'sat' || q === 'more' ? q : 'cards' })

  useEffect(() => {
    if (!supabase) return
    const q =
      profile.target_mode === 'schools' && profile.target_school_ids.length > 0
        ? supabase.from('schools').select('*').in('id', profile.target_school_ids)
        : profile.target_mode === 'tier' && profile.target_tier
          ? tierSchoolsQuery(profile.target_tier)
          : null
    if (!q) { setSchools([]); return }
    q.then(({ data }) => setSchools(localizeRows((data ?? []) as School[]).sort((a, b) => (a.usnews_rank ?? 9999) - (b.usnews_rank ?? 9999))))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // 학교 상세에서 /targets#school-{id}로 오면 해당 카드로 스크롤
  useEffect(() => {
    if (!schools || schools.length === 0) return
    const hash = window.location.hash
    if (!hash.startsWith('#school-')) return
    window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    window.history.replaceState(window.history.state, '', window.location.pathname)
  }, [schools])

  if (schools === null) return <PageSkeleton />

  return (
    <div className="min-h-dvh bg-gray-50">
      <div className="mx-auto flex max-w-md flex-col px-5 py-6 md:max-w-5xl">
        <div className="flex items-center justify-between gap-2 md:items-baseline">
          <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900"><Target size={20} strokeWidth={2} />{t('내 목표 학교', 'My target schools')}</h1>
          <span className="flex items-center gap-2 text-xs text-gray-400">
            {profile.target_mode === 'tier' && profile.target_tier
              ? tierLabels[profile.target_tier]
              : t(`${schools.length}개`, `${schools.length} school${schools.length === 1 ? '' : 's'}`)}
            {schools.length > 0 && <button data-targets-add onClick={() => navigate('/schools')} className="inline-flex items-center gap-1 rounded-full bg-gray-900 px-3 py-1.5 text-[13px] font-semibold text-white active:bg-gray-700 md:hidden"><Search size={13} strokeWidth={2.2} />{t('추가', 'Add')}</button>}
          </span>
        </div>

        {profile.target_mode === 'tier' && profile.target_tier && schools.length > 0 && (
          <p className="mt-1 text-xs text-gray-500">
            {t('이 순위대 종합대 중 상위 10곳을 보여줘요. 구체적인 학교를 고르려면 대학 둘러보기에서 ＋로 담아보세요.', 'Showing the top 10 universities in this rank range. To pick specific schools, add them with ＋ from Browse colleges.')}
          </p>
        )}

        <div data-targets-tools className={`max-md:order-2 ${schools.length > 0 && tab !== 'more' ? 'hidden md:block' : ''}`}>
          <AiSchoolPicks userId={userId} profile={profile} className="mt-3" />
          <GradePosition userId={userId} profile={profile} className="mt-3" />
          <ArtSchoolRecs profile={profile} className="mt-3" />
          <MusicSchoolRecs profile={profile} className="mt-3" />
        </div>

        {schools.length === 0 ? (
          <div className="max-md:order-1 mt-8 rounded-2xl border-2 border-dashed border-gray-300 bg-white px-5 py-8 text-center">
            <p className="text-sm text-gray-500">{t('아직 목표 학교가 없어요.', 'No target schools yet.')}</p>
            <button onClick={() => navigate('/schools')} className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white active:bg-blue-700">
              {t('대학 둘러보고 담기', 'Browse and add colleges')}
            </button>
          </div>
        ) : (
          <>
            <div data-targets-actions className={`max-md:order-4 mt-3 grid-cols-2 gap-2 md:flex ${tab === 'more' ? 'grid' : 'hidden'}`}>
              <button onClick={() => navigate('/schools')} className="inline-flex items-center justify-center gap-1 rounded-full border-2 border-gray-200 bg-white px-3 py-2 text-[13px] font-semibold text-gray-700 active:bg-gray-50 md:py-1.5 md:text-xs">
                <Search size={13} strokeWidth={2} />{t('둘러보기 · 추가/제거', 'Browse · add/remove')}
              </button>
              {schools.length >= 2 && (
                <button
                  onClick={() => navigate(`/compare?ids=${schools.map((s) => s.id).join(',')}`)}
                  className="inline-flex items-center justify-center gap-1 rounded-full border-2 border-gray-200 bg-white px-3 py-2 text-[13px] font-semibold text-gray-700 active:bg-gray-50 md:py-1.5 md:text-xs"
                >
                  <Scale size={13} strokeWidth={2} />{t('비교하기', 'Compare')}
                </button>
              )}
              <button onClick={() => navigate('/map')} className="inline-flex items-center justify-center gap-1 rounded-full border-2 border-gray-200 bg-white px-3 py-2 text-[13px] font-semibold text-gray-700 active:bg-gray-50 md:py-1.5 md:text-xs">
                <MapIcon size={13} strokeWidth={2} />{t('지도로 보기', 'Map view')}
              </button>
              <button onClick={() => navigate('/app/colleges')} className="inline-flex items-center justify-center gap-1 rounded-full border-2 border-blue-200 bg-blue-50 px-3 py-2 text-[13px] font-semibold text-blue-700 active:bg-blue-100 md:py-1.5 md:text-xs">
                <ClipboardList size={13} strokeWidth={2} />{t('지원 준비 표', 'Application table')}
              </button>
            </div>
            {/* 탭 — 한 번에 하나만 */}
            <div className="max-md:order-1 mt-4 grid grid-cols-4 gap-1 rounded-2xl bg-gray-200/70 p-1 md:grid-cols-3 md:gap-1.5 md:rounded-none md:bg-transparent md:p-0">
              {([
                ['cards', t('학교 카드', 'School cards'), t('학교', 'Schools')],
                ['more', t('내 위치·준비', 'Position & prep'), t('내 위치·준비', 'My position')],
                ['aid', t('재정지원 순위', 'Aid ranking'), t('재정지원', 'Aid')],
                ['sat', t('SAT 제출 판단', 'Send SAT?'), t('SAT 제출', 'Send SAT?')],
              ] as [Tab, string, string][]).map(([k, label, short]) => (
                <button
                  key={k}
                  data-targets-tab={k}
                  onClick={() => setTab(k)}
                  aria-pressed={tab === k}
                  className={`rounded-xl px-1 py-2.5 text-[13px] font-semibold md:border-2 md:px-2 md:py-2 md:text-sm ${k === 'more' ? 'md:hidden' : ''} ${tab === k || (k === 'cards' && tab === 'more') ? (tab === k ? 'bg-gray-900 text-white md:border-gray-900' : 'text-gray-600 md:border-gray-900 md:bg-gray-900 md:text-white') : 'text-gray-600 md:border-gray-200 md:bg-white'}`}
                >
                  <span className="md:hidden">{short}</span><span className="hidden md:inline">{label}</span>
                </button>
              ))}
            </div>

            {/* SAT·ACT 제출 판단 (선택 제출 학교) */}
            {tab === 'sat' && (
              <div className="max-md:order-3 flex flex-col gap-3">
                <TargetTestWeight schools={schools} />
                <SatSubmitHelper userId={userId} profile={profile} schools={schools} />
              </div>
            )}

            {/* 재정지원 순위 */}
            {tab === 'aid' && (
              <div className="max-md:order-3 mt-3">
                <AidRanking schools={schools} status={profile.applicant_status === 'domestic' ? 'domestic' : 'intl'} />
              </div>
            )}

            {/* 학교 카드 */}
            {(tab === 'cards' || tab === 'more') && (
              <div className="max-md:order-3 mt-3">
                {/* 폰: 학교마다 다른 점 요약은 '내 위치·준비' 탭에서, 학교 카드는 '학교' 탭에서 */}
                {profile.target_mode === 'schools' && <div className={tab === 'cards' ? 'hidden md:block' : ''}><TargetPolicyCard userId={userId} schools={schools} className="mb-3" /></div>}
                <div className={tab === 'more' ? 'hidden md:block' : ''}>
                <SchoolCards
                  schools={schools}
                  satBand={profile.sat_status === 'taken' ? profile.sat_band : null}
                  majorPrimary={profile.major_primary}
                  aidStatus={profile.applicant_status === 'domestic' ? 'domestic' : null}
                  mine={mine}
                  policyFor={profile.target_mode === 'schools' ? userId : null}
                  myState={profile.applicant_status === 'domestic' && profile.us_state && profile.us_state !== 'outside' ? profile.us_state : null}
                />
                </div>
              </div>
            )}
            <p className={`max-md:order-5 mt-4 text-xs text-gray-400 ${tab === 'more' ? 'max-md:hidden' : ''}`}>
              {t('학교 추가·제거는 둘러보기의 각 학교 카드에서 해요. 분류(Reach·Target·Safety), 지원 방식, 학교별 준비물, 원서 비용은 내 원서 → 지원의 표 한 곳에 모여 있어요.', 'Add or remove schools from each card in Browse. Labels (Reach/Target/Safety), rounds, per-school checklists and application costs all live in one table under My App → Colleges.')}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
