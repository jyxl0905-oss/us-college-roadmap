import { useMemo } from 'react'
import { geoAlbersUsa } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import statesTopo from 'us-atlas/states-albers-10m.json'
import coordsData from '../data/school-coords.json'
import type { School } from '../lib/types'
import SchoolLogo from './SchoolLogo'
import { t } from '../i18n'

// 학교 비교용 작은 미국 지도 — 비교하는 학교만 번호·로고로 표시 (주 경계: us-atlas, 좌표: College Scorecard 공식 위경도)
const W = 975
const H = 610
const coords = coordsData as unknown as Record<string, [number, number]>
const project = geoAlbersUsa().scale(1300).translate([W / 2, H / 2])
type Geom = { type: string; coordinates: number[][][] | number[][][][] }
const ring = (r: number[][]) => 'M' + r.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') + 'Z'
const path = (g: Geom) => (g.type === 'Polygon' ? (g.coordinates as number[][][]).map(ring).join('') : g.type === 'MultiPolygon' ? (g.coordinates as number[][][][]).map((p) => p.map(ring).join('')).join('') : '')

export default function CompareMap({ schools, colors }: { schools: School[]; colors: string[] }) {
  const states = useMemo(() => {
    const topo = statesTopo as unknown as Topology<{ states: GeometryCollection }>
    const fc = feature(topo, topo.objects.states) as unknown as { features: { geometry: Geom; id: string }[] }
    return fc.features.map((f) => ({ id: f.id, d: path(f.geometry) }))
  }, [])
  const pts = schools.map((s, i) => {
    const c = coords[String(s.id)]
    const p = c ? project([c[1], c[0]]) : null
    return p ? { s, i, x: p[0], y: p[1] } : null
  }).filter((p): p is { s: School; i: number; x: number; y: number } => p !== null)
  // 같은 도시의 학교끼리 겹치지 않게 살짝 벌림
  const placed: { x: number; y: number }[] = []
  const R = 27
  for (const p of pts) {
    let tries = 0
    while (placed.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < R * 1.7) && tries < 12) { p.x += R * 1.1; p.y += tries % 2 ? R * 0.9 : -R * 0.9; tries++ }
    placed.push({ x: p.x, y: p.y })
  }
  return (
    <svg data-compare-map viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('비교하는 학교의 위치', 'Where the compared schools are')}>
      {states.map((p) => <path key={p.id} d={p.d} className="map-state" />)}
      {pts.map(({ s, i, x, y }) => (
        <g key={s.id}>
          <circle cx={x} cy={y} r={R} fill="#fff" stroke={colors[i % colors.length]} strokeWidth={6} />
          <text x={x} y={y + 9} textAnchor="middle" fontSize={26} fontWeight={700} fill={colors[i % colors.length]}>{i + 1}</text>
          <foreignObject x={x - 18} y={y - 18} width={36} height={36}><SchoolLogo schoolId={s.id} name={s.name} size={36} /></foreignObject>
          <circle cx={x + 22} cy={y + 20} r={13} fill={colors[i % colors.length]} stroke="#fff" strokeWidth={2.5} />
          <text x={x + 22} y={y + 26} textAnchor="middle" fontSize={17} fontWeight={700} fill="#fff">{i + 1}</text>
        </g>
      ))}
    </svg>
  )
}
