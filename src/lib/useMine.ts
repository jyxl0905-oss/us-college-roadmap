import { useEffect, useState } from 'react'
import type { ProfileRow } from './profile'
import { satBandMid } from './score'
import { bestSat, loadAppRecords } from '../app/appData'
import { computeGpa } from '../app/gpa'

// 내 숫자 — 내 원서에 적어 둔 과목 성적으로 계산한 UW GPA와 가장 높은 SAT (SAT 점수가 없으면 설문에서 고른 점수대의 가운데 값)
export interface Mine { gpa: number | null; sat: number | null; satIsBand: boolean; loaded: boolean }
export function useMine(userId: string | null, profile: ProfileRow | null): Mine {
  const [m, setM] = useState<Mine>({ gpa: null, sat: null, satIsBand: false, loaded: !userId })
  useEffect(() => {
    let off = false
    const band = profile && profile.sat_status === 'taken' && profile.sat_band ? satBandMid[profile.sat_band] ?? null : null
    if (!userId) { setM({ gpa: null, sat: band, satIsBand: band != null, loaded: true }); return }
    loadAppRecords(userId).then((r) => {
      if (off) return
      const g = computeGpa(r.courses)
      const s = bestSat(r.tests)
      const sat = s?.total != null ? Number(s.total) : null
      setM({ gpa: g ? g.unweighted : null, sat: sat ?? band, satIsBand: sat == null && band != null, loaded: true })
    }).catch(() => { if (!off) setM({ gpa: null, sat: band, satIsBand: band != null, loaded: true }) })
    return () => { off = true }
  }, [userId, profile?.sat_band, profile?.sat_status]) // eslint-disable-line react-hooks/exhaustive-deps
  return m
}
