import { useEffect, useState } from 'react'
import { Sparkles, Plus, Check, RotateCcw, ChevronDown } from 'lucide-react'
import { t, getLang } from '../i18n'
import { navigate, slugify } from '../lib/router'
import { supabase } from '../lib/supabase'
import { saveProfile, type ProfileRow } from '../lib/profile'
import { isDemoUser } from '../demo/demoData'
import { buildAiProfile } from '../assistant/aiProfile'
import { profileBus } from '../assistant/profileBus'
import { bestSat, loadAppRecords } from '../app/appData'
import SchoolLogo from '../browse/SchoolLogo'

// AI 학교 추천 — 학생이 원할 때만(버튼), 정보 참고에 동의한 경우만. AI는 사이트 학교 표 안에서 학교와 한 줄 이유만 고르고,
// 화면의 숫자(순위·합격률·SAT 범위)는 DB 공식 값을 그대로 보여줌. 합격 가능성은 말하지 않음 (설계: docs/ai-school-picks-review.md)
interface Pick { id: number; reason: string }
interface Saved { at: string; picks: Pick[]; note: string }
interface Row { id: number; name: string; name_ko: string | null; usnews_rank: number | null; lac_rank: number | null; state: string | null; overall_accept_rate: number | null; intl_accept_rate: number | null; sat_mid50_low: number | null; sat_mid50_high: number | null }
interface Status { open: boolean; limit: number; used: number }

const storeKey = (userId: string) => `ai_picks_${userId}`
const foldKey = (userId: string) => `ai_picks_fold_${userId}` // 받은 추천을 접어 둔 상태 — 이 브라우저에서 기억
// 개발용 화면 확인(/?pickstest): 로그인 없이 예시 추천 3곳으로 접기·펼치기 확인. 실제 배포본에서는 꺼짐
const devTest = import.meta.env.DEV && typeof window !== 'undefined' && window.location.search.includes('pickstest')

export default function AiSchoolPicks({ userId, profile, className = '' }: { userId: string; profile: ProfileRow; className?: string }) {
  const [status, setStatus] = useState<Status | null>(devTest ? { open: true, limit: 10, used: 0 } : null)
  const [saved, setSaved] = useState<Saved | null>(() => {
    if (devTest) return { at: '2026-12-14T00:00:00Z', note: '(개발용 예시)', picks: profile.target_school_ids.slice(0, 3).map((id) => ({ id, reason: '(개발용 예시 이유)' })) }
    try { return JSON.parse(localStorage.getItem(storeKey(userId)) ?? 'null') as Saved | null } catch { return null }
  })
  const [folded, setFolded] = useState(() => { try { return localStorage.getItem(foldKey(userId)) === '1' } catch { return false } })
  const [rows, setRows] = useState<Map<number, Row>>(new Map())
  const [mySat, setMySat] = useState<number | null>(null)
  const [wish, setWish] = useState('')
  const [age, setAge] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState<number | null>(null)
  const demo = isDemoUser(userId) && !devTest
  const fold = (v: boolean) => { setFolded(v); try { if (v) localStorage.setItem(foldKey(userId), '1'); else localStorage.removeItem(foldKey(userId)) } catch { /* 저장 못 해도 화면에서는 접힘 */ } }

  useEffect(() => {
    if (demo || devTest || !supabase) return
    void supabase.rpc('ai_status').then(({ data }) => setStatus((data as Status) ?? null), () => setStatus(null))
    loadAppRecords(userId).then((r) => { const b = bestSat(r.tests); setMySat(b?.total != null ? Number(b.total) : null) }).catch(() => { /* SAT 위치만 생략 */ })
  }, [userId, demo])

  // 추천된 학교의 공식 숫자는 DB에서 직접 읽음
  const ids = (saved?.picks ?? []).map((p) => p.id).join(',')
  useEffect(() => {
    if (!ids || !supabase) return
    void supabase.from('schools').select('id,name,name_ko,usnews_rank,lac_rank,state,overall_accept_rate,intl_accept_rate,sat_mid50_low,sat_mid50_high').in('id', ids.split(',').map(Number))
      .then(({ data }) => setRows(new Map(((data ?? []) as Row[]).map((r) => [r.id, r]))))
  }, [ids])

  if (demo || !supabase || !status?.open) return null
  const consent = !!profile.ai_profile_consent
  const intl = profile.applicant_status !== 'domestic'
  const targets = profile.target_mode === 'schools' ? profile.target_school_ids : []
  const left = Math.max(0, status.limit - status.used)
  const isFolded = folded && !!saved && !busy // 받은 추천이 있을 때만 접힘

  const run = async (giveConsent: boolean) => {
    if (busy || !supabase) return
    setBusy(true)
    setError(null)
    try {
      let p = profile
      if (giveConsent && !consent) {
        const patch = { ai_profile_consent: true, ai_consent_at: new Date().toISOString() }
        const { error: e } = await supabase.from('profiles').update(patch).eq('user_id', userId)
        if (e) throw new Error('consent')
        profileBus.patch(patch)
        p = { ...profile, ...patch }
      }
      const { data: sess } = await supabase.auth.getSession()
      const token = sess.session?.access_token
      if (!token) { setError(t('다시 로그인해 주세요.', 'Please sign in again.')); return }
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ask`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'recommend', wish: wish.trim(), lang: getLang(), profile: await buildAiProfile(userId, p) }),
      })
      const body = await res.json().catch(() => ({})) as { picks?: Pick[]; note?: string; used?: number; limit?: number; error?: string }
      if (!res.ok) {
        setError(body.error === 'limit' ? t(`오늘 AI 사용 ${body.limit ?? status.limit}회를 다 썼어요. 내일 다시 해 주세요.`, `You've used all ${body.limit ?? status.limit} AI requests today. Try again tomorrow.`)
          : body.error === 'budget' ? t('이번 달 AI 사용량이 다 찼어요. 다음 달에 다시 열려요.', 'This month’s AI budget is used up. It reopens next month.')
          : body.error === 'busy' ? t('지금 요청이 많아요. 잠시 뒤 다시 해 주세요.', 'It’s busy right now. Please try again shortly.')
          : t('추천을 만들지 못했어요. 잠시 뒤 다시 해 주세요.', 'Couldn’t build recommendations. Please try again shortly.'))
        return
      }
      if (!body.picks?.length) { setError(t('추천할 학교를 고르지 못했어요. 기록을 조금 더 채운 뒤 다시 해 주세요.', 'Couldn’t pick schools. Add a bit more to your record and try again.')); return }
      const next: Saved = { at: new Date().toISOString(), picks: body.picks, note: body.note ?? '' }
      setSaved(next)
      fold(false) // 새로 받으면 펼쳐서 보여 줌
      try { localStorage.setItem(storeKey(userId), JSON.stringify(next)) } catch { /* 저장 불가 — 화면에만 */ }
      if (body.used != null) setStatus((s) => (s ? { ...s, used: body.used!, limit: body.limit ?? s.limit } : s))
    } catch {
      setError(t('연결이 끊겼어요. 다시 시도해 주세요.', 'Connection lost. Please try again.'))
    } finally { setBusy(false) }
  }

  const addTarget = async (id: number) => {
    if (adding !== null || targets.includes(id)) return
    setAdding(id)
    const patch = { target_mode: 'schools' as const, target_tier: null, target_school_ids: [...targets, id] }
    try { await saveProfile(userId, { ...profile, ...patch }); profileBus.patch(patch) }
    catch { alert(t('저장에 실패했어요. 네트워크를 확인하고 다시 시도해주세요.', 'Could not save. Check your connection and try again.')) }
    finally { setAdding(null) }
  }

  // 내 SAT가 학교 중간 50% 범위의 어디인지 — 사실만 (합격 가능성 아님)
  const satLine = (r: Row) => {
    if (r.sat_mid50_low == null || r.sat_mid50_high == null) return null
    const range = `SAT ${r.sat_mid50_low}–${r.sat_mid50_high}`
    if (mySat == null) return range
    const pos = mySat < r.sat_mid50_low ? t('범위 아래', 'below range') : mySat > r.sat_mid50_high ? t('범위 위', 'above range') : t('범위 안', 'within range')
    return `${range} · ${t(`내 ${mySat}점은 ${pos}`, `my ${mySat} is ${pos}`)}`
  }

  return (
    <div data-ai-picks className={`rounded-2xl border-2 border-violet-200 bg-white px-4 py-4 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 font-semibold text-gray-900"><Sparkles size={17} strokeWidth={2} className="text-violet-600" />{t('AI 학교 추천', 'AI school suggestions')}</p>
        {saved && (
          <button data-ai-picks-fold onClick={() => fold(!isFolded)} aria-expanded={!isFolded} className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-violet-700 active:bg-violet-50">
            {isFolded ? t('펼치기', 'Show') : t('접기', 'Hide')}<ChevronDown size={16} className={`transition-transform ${isFolded ? '' : 'rotate-180'}`} />
          </button>
        )}
      </div>
      {isFolded && saved && (
        <p data-ai-picks-summary className="mt-1 text-sm text-gray-500">{t(`추천받은 학교 ${saved.picks.length}곳 · 받은 날 ${saved.at.slice(0, 10)}`, `${saved.picks.length} suggested schools · received ${saved.at.slice(0, 10)}`)}</p>
      )}
      {!isFolded && (<>
      <p className="mt-1 text-sm leading-relaxed text-gray-600">
        {t('내가 적어 둔 전공·성적·시험·활동 기록을 보고, 이 사이트에 있는 학교 중에서 살펴볼 만한 곳을 AI가 골라 줘요. 원할 때만 눌러서 받아요.', 'AI looks at the majors, grades, tests and activities you recorded and picks schools from this site worth a look. Only when you ask.')}
      </p>

      {!consent && (
        <div className="mt-3 rounded-xl bg-gray-50 px-3 py-3 text-sm text-gray-700">
          <p>{t('추천을 받으려면 내 기록이 Anthropic(Claude AI 제공사, 미국)으로 전송돼요: 학년, 지원 신분, 전공, 목표 학교, GPA·과목과 성적, 시험 점수, 활동·수상, 계획, 지원 학교·추천서·에세이 진행 상황.', 'To get suggestions, your record is sent to Anthropic (the Claude AI provider, U.S.): grade, applicant status, majors, target schools, GPA, courses and grades, test scores, activities and honors, plans, and your college-list, recommender and essay progress.')}</p>
          <p className="mt-1.5 text-xs text-gray-500">{t('이름·이메일·다니는 학교, 에세이 본문·메모, 추천인 이름은 보내지 않아요. AI 도우미의 "내 정보 참고" 동의와 같은 설정이고, 설정에서 언제든 끌 수 있어요.', 'Your name, email, school, essay drafts/notes and recommender names are never sent. This is the same setting as the assistant’s “use my info” consent; turn it off anytime in Settings.')}</p>
          <label className="mt-2 flex items-center gap-2 text-sm text-gray-800">
            <input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} className="h-4 w-4 accent-gray-900" />
            {t('만 14세 이상이에요', 'I am 14 or older')}
          </label>
        </div>
      )}

      {saved && (
        <div className="mt-3 flex flex-col gap-2">
          {saved.note && <p className="rounded-lg bg-violet-50 px-3 py-2 text-xs leading-relaxed text-violet-900">{saved.note}</p>}
          {saved.picks.map((p) => {
            const r = rows.get(p.id)
            if (!r) return null
            const rate = intl && r.intl_accept_rate != null ? t(`국제학생 합격률 ${r.intl_accept_rate}%`, `Intl. admit rate ${r.intl_accept_rate}%`) : r.overall_accept_rate != null ? t(`합격률 ${r.overall_accept_rate}%`, `Admit rate ${r.overall_accept_rate}%`) : null
            const facts = [r.usnews_rank && !r.lac_rank ? `US News #${r.usnews_rank}` : r.lac_rank ? `LAC #${r.lac_rank}` : null, r.state, rate, satLine(r)].filter(Boolean).join(' · ')
            const mine = targets.includes(p.id)
            return (
              <div key={p.id} data-pick={p.id} className="rounded-xl border border-gray-200 px-3 py-3">
                <div className="flex items-center gap-2.5">
                  <SchoolLogo schoolId={r.id} name={r.name} size={28} />
                  <button onClick={() => navigate(`/schools/${slugify(r.name)}`)} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-semibold text-gray-900 underline decoration-gray-300 underline-offset-2">{getLang() === 'ko' ? r.name_ko ?? r.name : r.name}</span>
                    <span className="block text-[11px] text-gray-500">{facts}</span>
                  </button>
                  <button onClick={() => void addTarget(p.id)} disabled={mine || adding !== null} aria-label={mine ? t('목표에 담았어요', 'In my targets') : t('목표에 담기', 'Add to targets')}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold ${mine ? 'bg-green-50 text-green-700' : 'bg-gray-900 text-white disabled:opacity-50'}`}>
                    {mine ? <Check size={13} strokeWidth={2.5} /> : <Plus size={13} strokeWidth={2.5} />}{mine ? t('담음', 'Added') : t('담기', 'Add')}
                  </button>
                </div>
                {p.reason && <p className="mt-1.5 text-[13px] leading-relaxed text-gray-700">{p.reason}</p>}
              </div>
            )
          })}
        </div>
      )}

      <input value={wish} onChange={(e) => setWish(e.target.value.slice(0, 200))} placeholder={t('바라는 점이 있으면 적어요 (선택) — 예: 캘리포니아, 장학금 있는 곳', 'Anything you want? (optional) — e.g. California, schools with scholarships')}
        aria-label={t('바라는 점 (선택)', 'Wishes (optional)')} className="mt-3 w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none" />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <button onClick={() => void run(!consent)} disabled={busy || left === 0 || (!consent && !age)}
        className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white active:bg-violet-700 disabled:bg-gray-300">
        {saved ? <RotateCcw size={15} strokeWidth={2} /> : <Sparkles size={15} strokeWidth={2} />}
        {busy ? t('학교를 고르는 중… (10~30초)', 'Picking schools… (10–30s)') : saved ? t('다시 추천받기', 'Get new suggestions') : consent ? t('AI에게 학교 추천받기', 'Get AI school suggestions') : t('동의하고 추천받기', 'Agree and get suggestions')}
      </button>
      <p className="mt-2 text-[11px] leading-relaxed text-gray-400">
        {t(`AI가 고른 참고용 목록이에요. 합격 가능성을 뜻하지 않고, AI는 틀릴 수 있어요. 학교 옆 숫자는 AI가 쓴 것이 아니라 이 사이트의 공식 자료예요. 오늘 남은 AI 사용 ${left}/${status.limit}회 (AI 도우미와 함께 셈).`, `A reference list picked by AI. It says nothing about admission chances, and AI can be wrong. The numbers next to each school come from this site’s official data, not from the AI. AI requests left today: ${left}/${status.limit} (shared with the assistant).`)}
        {saved && ` ${t('받은 날', 'Received')}: ${saved.at.slice(0, 10)}`}
      </p>
      </>)}
    </div>
  )
}
