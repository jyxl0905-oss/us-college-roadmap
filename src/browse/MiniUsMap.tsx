import { geoAlbersUsa } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import statesTopo from 'us-atlas/states-albers-10m.json'
import coordsData from '../data/school-coords.json'

// 학교 카드용 아주 작은 미국 지도 — 나라 윤곽 위에 학교 자리만 점 하나 (윤곽: us-atlas, 좌표: College Scorecard 공식 위경도)
const W = 975
const H = 610
const coords = coordsData as unknown as Record<string, [number, number]>
const project = geoAlbersUsa().scale(1300).translate([W / 2, H / 2])
type Geom = { type: string; coordinates: number[][][] | number[][][][] }

// 작게 그리므로 윤곽선의 점을 솎아 냄(3 단위보다 가까운 점은 건너뜀, 아주 작은 섬은 뺌)
const ring = (r: number[][]) => {
  const out: number[][] = []
  for (const p of r) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) >= 3) out.push(p) }
  return out.length < 6 ? '' : 'M' + out.map((p) => `${Math.round(p[0])},${Math.round(p[1])}`).join('L') + 'Z'
}
let outline: string | null = null
export const nation = () => {
  if (outline == null) {
    const topo = statesTopo as unknown as Topology<{ nation: GeometryCollection }>
    const fc = feature(topo, topo.objects.nation) as unknown as { features: { geometry: Geom }[] }
    outline = fc.features.map(({ geometry: g }) => (g.type === 'Polygon' ? (g.coordinates as number[][][]).map(ring).join('') : (g.coordinates as number[][][][]).map((p) => p.map(ring).join('')).join(''))).join('')
  }
  return outline
}

// 학교 id → 지도 위 자리 (좌표가 없으면 null)
export const spot = (schoolId: number | string): [number, number] | null => { const c = coords[String(schoolId)]; return c ? project([c[1], c[0]]) : null }
export const allSpots = (): [string, [number, number]][] => Object.keys(coords).map((id) => [id, spot(id)] as [string, [number, number] | null]).filter((x): x is [string, [number, number]] => x[1] !== null)
export const MAP_W = W
export const MAP_H = H

export default function MiniUsMap({ schoolId, label, className = '' }: { schoolId: number; label: string; className?: string }) {
  const c = coords[String(schoolId)]
  const p = c ? project([c[1], c[0]]) : null
  if (!p) return null
  return (
    <svg data-mini-map={schoolId} viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={label}>
      <path d={nation()} className="mini-map-land" />
      <circle cx={p[0]} cy={p[1]} r={62} className="map-dot-ring" fill="var(--color-blue-600, #2563eb)" strokeWidth={22} />
    </svg>
  )
}
