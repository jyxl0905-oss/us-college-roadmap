import { useState } from 'react'
import { Check, ChevronDown, ChevronRight, Compass, X } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'
import { saveProfile, type ProfileRow } from '../lib/profile'
import { majorsByTrack, majorDisplay, majorLabel } from '../data/majors'
import { profileBus } from '../assistant/profileBus'

// 홈 맨 위 한 줄 알림 — 희망 전공을 아직 안 골랐을 때만. 그 자리에서 바로 고르면 저장되고,
// '나중에'(X)로 닫으면 2주 뒤에 다시 한 번 알려 줌 (미정으로 두는 것도 괜찮으므로 조르지 않게)
const KEY = 'major_nudge_later'
const AGAIN_MS = 14 * 24 * 60 * 60 * 1000
const snoozed = () => { try { return Date.now() - (Number(localStorage.getItem(KEY)) || 0) < AGAIN_MS } catch { return false } }

export default function MajorNudge({ userId, profile, className = '' }: { userId: string; profile: ProfileRow; className?: string }) {
  const [later, setLater] = useState(snoozed)
  const [saved, setSaved] = useState<string | null>(null) // 방금 고른 전공 — 저장됐다는 한 줄을 보여 줌
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const parent = profile.user_role === 'parent'
  const missing = !profile.major_primary || profile.major_primary === 'undecided'

  const pick = async (v: string) => {
    if (!v || busy) return
    setBusy(true); setFailed(false)
    const patch = { major_primary: v, ...(profile.major_secondary === v ? { major_secondary: null } : {}) }
    try { await saveProfile(userId, { ...profile, ...patch }); profileBus.patch(patch); setSaved(v) }
    catch { setFailed(true) }
    setBusy(false)
  }
  const close = () => { try { localStorage.setItem(KEY, String(Date.now())) } catch { /* 저장 못 해도 닫기만 */ } setLater(true) }

  if (saved)
    return (
      <div data-major-nudge="saved" className={`no-print flex items-center gap-2.5 rounded-2xl border-2 border-gray-200 bg-white px-4 py-3 ${className}`}>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700"><Check size={16} strokeWidth={2.4} /></span>
        <p className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-gray-900">{majorLabel(saved)}</span>
          <span className="block text-xs leading-relaxed text-gray-500">{t('희망 전공으로 저장했어요. 설정에서 언제든 바꿀 수 있어요.', 'Saved as your intended major. Change it anytime in Settings.')}</span>
        </p>
        <button onClick={() => navigate(`/major/${saved}`)} className="inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold text-blue-600">{t('가이드 보기', 'See guide')}<ChevronRight size={15} strokeWidth={2.2} /></button>
      </div>
    )
  if (!missing || later || profile.graduated) return null

  return (
    <div data-major-nudge className={`no-print flex items-start gap-3 rounded-2xl border-2 border-blue-200 bg-white py-3 pl-4 pr-1.5 ${className}`}>
      <Compass size={20} strokeWidth={2} className="mt-0.5 shrink-0 text-blue-600" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-gray-900">{parent ? t('아직 자녀의 희망 전공을 고르지 않았어요', 'No intended major picked yet') : t('아직 희망 전공을 고르지 않았어요', 'You haven’t picked a major yet')}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-gray-500">{t('고르면 체크리스트·과목 추천·학교 비교가 전공에 맞게 바뀌어요. 언제든 바꿀 수 있어요.', 'Your checklist, course suggestions and school comparisons will follow it. Change it anytime.')}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
          {/* 보이는 건 버튼, 누르면 기기의 기본 선택 창이 열림 (폰에서 가장 고르기 편한 방식) */}
          <label className={`relative inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white active:bg-blue-700 ${busy ? 'opacity-60' : ''}`}>
            {busy ? t('저장 중…', 'Saving…') : t('전공 고르기', 'Pick a major')}<ChevronDown size={15} strokeWidth={2.4} />
            <select data-major-nudge-select aria-label={t('희망 전공 고르기', 'Pick your intended major')} value="" disabled={busy} onChange={(e) => void pick(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
              <option value="" disabled>{t('전공 고르기', 'Pick a major')}</option>
              <optgroup label={t('이과 (STEM)', 'STEM')}>{majorsByTrack('stem').map((m) => <option key={m.value} value={m.value}>{majorDisplay(m)}</option>)}</optgroup>
              <optgroup label={t('문과 (Humanities·Social)', 'Humanities / Social')}>{majorsByTrack('liberal').map((m) => <option key={m.value} value={m.value}>{majorDisplay(m)}</option>)}</optgroup>
            </select>
          </label>
          <button onClick={() => navigate('/majors')} className="inline-flex items-center gap-0.5 text-sm font-semibold text-blue-600">{t('전공 둘러보기', 'Explore majors')}<ChevronRight size={15} strokeWidth={2.2} /></button>
        </div>
        {failed && <p className="mt-2 text-xs text-red-600">{t('저장하지 못했어요. 네트워크를 확인하고 다시 골라 주세요.', 'Couldn’t save. Check your connection and pick again.')}</p>}
      </div>
      <button onClick={close} aria-label={t('나중에', 'Later')} className="shrink-0 rounded-lg p-2 text-gray-400 active:bg-gray-100"><X size={16} /></button>
    </div>
  )
}
