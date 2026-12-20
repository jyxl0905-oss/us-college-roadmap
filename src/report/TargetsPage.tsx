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
  type Tab = 'cards' | 'aid' | 'sat'
  const [tab, setTab] = useState<Tab>(() => { const q = new URLSearchParams(window.location.search).get('tab'); return q === 'aid' || q === 'sat' ? q : 'cards' })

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
      <div className="mx-auto max-w-md px-5 py-6 md:max-w-5xl">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900"><Target size={20} strokeWidth={2} />{t('내 목표 학교', 'My target schools')}</h1>
          <span className="text-xs text-gray-400">
            {profile.target_mode === 'tier' && profile.target_tier
              ? tierLabels[profile.target_tier]
              : t(`${schools.length}개`, `${schools.length} school${schools.length === 1 ? '' : 's'}`)}
          </span>
        </div>

        {profile.target_mode === 'tier' && profile.target_tier && schools.length > 0 && (
          <p className="mt-1 text-xs text-gray-500">
            {t('이 순위대 종합대 중 상위 10곳을 보여줘요. 구체적인 학교를 고르려면 대학 둘러보기에서 ＋로 담아보세요.', 'Showing the top 10 universities in this rank range. To pick specific schools, add them with ＋ from Browse colleges.')}
          </p>
        )}

        <AiSchoolPicks userId={userId} profile={profile} className="mt-3" />
        <GradePosition userId={userId} profile={profile} className="mt-3" />
        <ArtSchoolRecs profile={profile} className="mt-3" />
        <MusicSchoolRecs profile={profile} className="mt-3" />

        {schools.length === 0 ? (
          <div className="mt-8 rounded-2xl border-2 border-dashed border-gray-300 bg-white px-5 py-8 text-center">
            <p className="text-sm text-gray-500">{t('아직 목표 학교가 없어요.', 'No target schools yet.')}</p>
            <button onClick={() => navigate('/schools')} className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white active:bg-blue-700">
              {t('대학 둘러보고 담기', 'Browse and add colleges')}
            </button>
          </div>
        ) : (
          <>
            <div data-targets-actions className="mt-3 grid grid-cols-2 gap-2 sm:flex">
              <button onClick={() => navigate('/schools')} className="inline-flex items-center justify-center gap-1 rounded-full border-2 border-gray-200 bg-white px-3 py-2 text-[13px] font-semibold text-gray-700 active:bg-gray-50 sm:py-1.5 sm:text-xs">
                <Search size={13} strokeWidth={2} />{t('둘러보기 · 추가/제거', 'Browse · add/remove')}
              </button>
              {schools.length >= 2 && (
                <button
                  onClick={() => navigate(`/compare?ids=${schools.map((s) => s.id).join(',')}`)}
                  className="inline-flex items-center justify-center gap-1 rounded-full border-2 border-gray-200 bg-white px-3 py-2 text-[13px] font-semibold text-gray-700 active:bg-gray-50 sm:py-1.5 sm:text-xs"
                >
                  <Scale size={13} strokeWidth={2} />{t('비교하기', 'Compare')}
                </button>
              )}
              <button onClick={() => navigate('/map')} className="inline-flex items-center justify-center gap-1 rounded-full border-2 border-gray-200 bg-white px-3 py-2 text-[13px] font-semibold text-gray-700 active:bg-gray-50 sm:py-1.5 sm:text-xs">
                <MapIcon size={13} strokeWidth={2} />{t('지도로 보기', 'Map view')}
              </button>
              <button onClick={() => navigate('/app/colleges')} className="inline-flex items-center justify-center gap-1 rounded-full border-2 border-blue-200 bg-blue-50 px-3 py-2 text-[13px] font-semibold text-blue-700 active:bg-blue-100 sm:py-1.5 sm:text-xs">
                <ClipboardList size={13} strokeWidth={2} />{t('지원 준비 표', 'Application table')}
              </button>
            </div>
            {/* 탭 — 한 번에 하나만 */}
            <div className="mt-4 grid grid-cols-3 gap-1.5">
              {([
                ['cards', t('학교 카드', 'School cards')],
                ['aid', t('재정지원 순위', 'Aid ranking')],
                ['sat', t('SAT 제출 판단', 'Send SAT?')],
              ] as [Tab, string][]).map(([k, label]) => (
                <button
                  key={k}
                  data-targets-tab={k}
                  onClick={() => setTab(k)}
                  className={`rounded-xl border-2 px-2 py-2 text-sm font-semibold ${tab === k ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-600'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* SAT·ACT 제출 판단 (선택 제출 학교) */}
            {tab === 'sat' && (
              <div className="flex flex-col gap-3">
                <TargetTestWeight schools={schools} />
                <SatSubmitHelper userId={userId} profile={profile} schools={schools} />
              </div>
            )}

            {/* 재정지원 순위 */}
            {tab === 'aid' && (
              <div className="mt-3">
                <AidRanking schools={schools} status={profile.applicant_status === 'domestic' ? 'domestic' : 'intl'} />
              </div>
            )}

            {/* 학교 카드 */}
            {tab === 'cards' && (
              <div className="mt-3">
                {profile.target_mode === 'schools' && <TargetPolicyCard userId={userId} schools={schools} className="mb-3" />}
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
            )}
            <p className="mt-4 text-xs text-gray-400">
              {t('학교 추가·제거는 둘러보기의 각 학교 카드에서 해요. 분류(Reach·Target·Safety), 지원 방식, 학교별 준비물, 원서 비용은 내 원서 → 지원의 표 한 곳에 모여 있어요.', 'Add or remove schools from each card in Browse. Labels (Reach/Target/Safety), rounds, per-school checklists and application costs all live in one table under My App → Colleges.')}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
