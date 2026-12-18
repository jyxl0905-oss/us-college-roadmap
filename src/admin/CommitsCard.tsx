import { useEffect, useState } from 'react'

// 사이트를 고친 기록 — 공개 GitHub 저장소의 커밋 목록을 그대로 읽어 옴 (누구나 볼 수 있는 공개 정보, 관리자 화면에서만 불러옴)
const REPO = 'jyxl0905-oss/us-college-roadmap'
const API = `https://api.github.com/repos/${REPO}/commits`
const CACHE_KEY = 'admin_commits_v1'
interface Commit { sha: string; at: string; title: string; detail: string }
interface Data { total: number | null; commits: Commit[]; fetched: number }

// 커밋 메시지 첫 줄을 '제목 — 설명'으로 나눔. 끝의 (사용자 요청)·(사용자 승인) 표시는 뺌
function parse(msg: string): { title: string; detail: string } {
  const line = msg.split('\n')[0].replace(/\s*\((사용자 요청|사용자 승인)[^)]*\)\s*$/, '').trim()
  const m = line.match(/^(.{4,60}?)(?:\s[—–-]\s|:\s)(.+)$/)
  return m ? { title: m[1], detail: m[2] } : { title: line.length > 60 ? `${line.slice(0, 58)}…` : line, detail: line.length > 60 ? line : '' }
}
const kstDay = (iso: string) => new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(0, 10) // 한국 시간 기준 날짜
const kstTime = (iso: string) => new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(11, 16)
const dayLabel = (d: string) => { const x = new Date(`${d}T00:00:00Z`); return `${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일 (${'일월화수목금토'[x.getUTCDay()]})` }

async function load(): Promise<Data> {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null') as Data | null
    if (c && Date.now() - c.fetched < 10 * 60e3) return c // 10분 동안은 다시 부르지 않음
  } catch { /* 새로 불러옴 */ }
  const [list, one] = await Promise.all([fetch(`${API}?per_page=100`), fetch(`${API}?per_page=1`)])
  if (!list.ok) throw new Error(String(list.status))
  const rows = (await list.json()) as { sha: string; commit: { message: string; author: { date: string } } }[]
  const last = one.ok ? one.headers.get('Link')?.match(/[?&]page=(\d+)>;\s*rel="last"/)?.[1] : null
  const data: Data = {
    total: last ? Number(last) : rows.length < 100 ? rows.length : null,
    commits: rows.map((r) => ({ sha: r.sha, at: r.commit.author.date, ...parse(r.commit.message) })),
    fetched: Date.now(),
  }
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(data)) } catch { /* 저장 못 해도 됨 */ }
  return data
}

export default function CommitsCard() {
  const [d, setD] = useState<Data | null>(null)
  const [err, setErr] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [days, setDays] = useState(3)
  const run = () => { setErr(false); load().then(setD).catch(() => setErr(true)) }
  useEffect(run, [])

  const today = kstDay(new Date().toISOString())
  const byDay = new Map<string, Commit[]>()
  for (const c of d?.commits ?? []) { const k = kstDay(c.at); byDay.set(k, [...(byDay.get(k) ?? []), c]) }
  // 최근 14일 막대 (커밋이 없는 날은 0)
  const last14 = Array.from({ length: 14 }, (_, i) => { const k = kstDay(new Date(Date.now() - (13 - i) * 864e5).toISOString()); return { day: k, n: byDay.get(k)?.length ?? 0 } })
  const oldest = d?.commits.length ? kstDay(d.commits[d.commits.length - 1].at) : null
  const covers14 = !!oldest && oldest <= last14[0].day // 불러온 100개가 14일을 다 덮는지
  const week = last14.slice(7).reduce((a, x) => a + x.n, 0)
  const max = Math.max(1, ...last14.map((x) => x.n))
  const dayKeys = [...byDay.keys()]

  return (
    <section data-commits className="min-w-0 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold text-gray-900">🛠 사이트를 고친 기록</h2>
          <p className="mt-0.5 text-xs text-gray-400">커밋 = 사이트를 한 번 고쳐서 올린 것 · 한국 시간 기준</p>
        </div>
        <a href={`https://github.com/${REPO}/commits/main`} target="_blank" rel="noreferrer" className="shrink-0 text-xs font-medium text-blue-600 underline">전체 보기 ↗</a>
      </div>
      {err ? <p className="mt-3 text-sm text-gray-500">기록을 불러오지 못했어요. <button onClick={run} className="font-semibold text-blue-600 underline">다시 불러오기</button></p> : !d ? <p className="mt-3 text-sm text-gray-400">불러오는 중…</p> : (
        <>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              [d.total != null ? d.total.toLocaleString() : `${d.commits.length}+`, '지금까지 고친 횟수'],
              [String(week), '최근 7일'],
              [String(byDay.get(today)?.length ?? 0), '오늘'],
            ].map(([n, l]) => (
              <div key={l} className="rounded-xl bg-gray-50 px-3 py-2.5">
                <p className="text-xl font-extrabold tabular-nums text-gray-900">{n}</p>
                <p className="text-[11px] text-gray-500">{l}</p>
              </div>
            ))}
          </div>

          <div className="mt-4">
            <p className="text-xs font-semibold text-gray-500">최근 14일 하루별 횟수{!covers14 && <span className="ml-1 font-normal text-gray-400">(최근 100번까지만 셈)</span>}</p>
            <div className="mt-1.5 flex h-20 items-end gap-1">
              {last14.map((x) => (
                <div key={x.day} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-0.5" title={`${dayLabel(x.day)} ${x.n}번`}>
                  <span className="text-[10px] tabular-nums text-gray-500">{x.n || ''}</span>
                  <div className={`w-full rounded-t ${x.day === today ? 'bg-blue-600' : 'bg-blue-300'}`} style={{ height: `${x.n ? Math.max(6, (x.n / max) * 52) : 2}px` }} />
                  <span className="text-[9px] tabular-nums text-gray-400">{Number(x.day.slice(8))}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {dayKeys.slice(0, days).map((k) => (
              <div key={k}>
                <p className="text-xs font-semibold text-gray-500">{dayLabel(k)}{k === today && ' · 오늘'} <span className="font-normal text-gray-400">· {byDay.get(k)!.length}번</span></p>
                <ul className="mt-1 flex flex-col">
                  {byDay.get(k)!.map((c) => (
                    <li key={c.sha} className="border-t border-gray-100 first:border-t-0">
                      <button onClick={() => setOpen(open === c.sha ? null : c.sha)} disabled={!c.detail} aria-expanded={open === c.sha} className="flex w-full items-start gap-2 py-2 text-left">
                        <span className="mt-0.5 w-10 shrink-0 text-[11px] tabular-nums text-gray-400">{kstTime(c.at)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-gray-900">{c.title}</span>
                          {c.detail && <span className={`mt-0.5 text-xs leading-relaxed text-gray-500 ${open === c.sha ? 'block' : 'line-clamp-1'}`}>{c.detail}</span>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {dayKeys.length > days && <button onClick={() => setDays((n) => n + 7)} className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 active:bg-gray-50">이전 기록 더 보기</button>}
          <p className="mt-2 text-xs text-gray-400">한 줄을 누르면 무엇을 했는지 전체 설명이 펼쳐져요 · 최근 100번까지 보여 줘요</p>
        </>
      )}
    </section>
  )
}
