// 시즌 체크인 안내(선택) — 새 시즌에 처음 들어왔을 때만 홈에 한 줄로 보이고, 하거나 닫으면 그 시즌에는 다시 안 뜸
const key = (userId: string) => `checkin_pending_${userId}`

export const setCheckinPending = (userId: string, season: string) => { try { localStorage.setItem(key(userId), season) } catch { /* 저장 못 하면 안내만 생략 */ } }
export const clearCheckinPending = (userId: string) => { try { localStorage.removeItem(key(userId)) } catch { /* ignore */ } }
export const isCheckinPending = (userId: string, season: string) => { try { return localStorage.getItem(key(userId)) === season } catch { return false } }
