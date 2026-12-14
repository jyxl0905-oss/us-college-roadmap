import { useEffect, useState } from 'react'
import type { ProfileRow } from './profile'
import { getLang } from '../i18n'

// 학교 정보를 어느 신분 기준으로 볼지 — 기본은 내 프로필의 지원 신분, 화면에서 바꾸면 이 브라우저에 기억
export type ViewAs = 'intl' | 'domestic'
const KEY = 'view_as'
const EVT = 'view-as-change'

function stored(): ViewAs | null {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'intl' || v === 'domestic' ? v : null
  } catch { return null }
}

// 프로필이 있으면 지원 신분, 없으면 한국어 방문자는 국제학생·영어 방문자는 미국 학생으로 시작
export function defaultViewAs(profile: ProfileRow | null): ViewAs {
  if (profile) return profile.applicant_status === 'domestic' ? 'domestic' : 'intl'
  return getLang() === 'ko' ? 'intl' : 'domestic'
}

export function useViewAs(profile: ProfileRow | null): [ViewAs, (v: ViewAs) => void] {
  const [choice, setChoice] = useState<ViewAs | null>(stored)
  useEffect(() => {
    const on = () => setChoice(stored())
    window.addEventListener(EVT, on)
    return () => window.removeEventListener(EVT, on)
  }, [])
  const set = (v: ViewAs) => {
    try { localStorage.setItem(KEY, v) } catch { /* 저장 못 해도 이번 화면에서는 바뀜 */ }
    setChoice(v)
    window.dispatchEvent(new Event(EVT))
  }
  return [choice ?? defaultViewAs(profile), set]
}

// 설정에서 지원 신분을 바꾸면, 전에 화면에서 따로 골라 둔 보기를 지워 새 신분을 따라가게 함
export function clearViewAs() {
  try { localStorage.removeItem(KEY) } catch { /* 지우지 못해도 화면의 전환 버튼으로 바꿀 수 있음 */ }
  window.dispatchEvent(new Event(EVT))
}
