import { nation, spot, allSpots, MAP_W, MAP_H } from '../browse/MiniUsMap'

// 첫 화면 '대학 지도' 미리보기 — 회색 점 = 사이트에 있는 학교 전부, 파란 점 = 예시 학생의 목표 학교 (좌표: College Scorecard 공식 위경도)
export default function HeroMapPreview({ ids, label }: { ids: number[]; label: string }) {
  const mine = new Set(ids.map(String))
  return (
    <svg data-hero-map viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full" role="img" aria-label={label}>
      <path d={nation()} className="mini-map-land" />
      {allSpots().filter(([id]) => !mine.has(id)).map(([id, p]) => <circle key={id} cx={p[0]} cy={p[1]} r={6.5} className="text-gray-500" fill="currentColor" fillOpacity={0.42} />)}
      {ids.map((id) => { const p = spot(id); return p && <circle key={id} cx={p[0]} cy={p[1]} r={24} className="map-dot-ring" fill="var(--color-blue-600, #2563eb)" strokeWidth={8} /> })}
    </svg>
  )
}
