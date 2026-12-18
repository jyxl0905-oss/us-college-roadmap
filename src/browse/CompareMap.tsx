import { useMemo } from 'react'
import { geoAlbersUsa } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import statesTopo from 'us-atlas/states-albers-10m.json'
import coordsData from '../data/school-coords.json'
import type { School } from '../lib/types'
import SchoolLogo from './SchoolLogo'
import { t } from '../i18n'

// 학교 비교용 작은 미국 지도 — 비교하는 학교만 표시 (주 경계: us-atlas, 좌표: College Scorecard 공식 위경도).
// 작은 점 = 학교의 실제 위치. 로고가 서로 겹치면 로고만 옆으로 빼고 실제 위치와 선으로 이음.
// 학교가 한 지역에 모여 있으면 그 지역을 확대해서 보여 줌.
const W = 975
const H = 610
const PIN = '#334155'
const coords = coordsData as unknown as Record<string, [number, number]>
const project = geoAlbersUsa().scale(1300).translate([W / 2, H / 2])
type Geom = { type: string; coordinates: number[][][] | number[][][][] }
const ring = (r: number[][]) => 'M' + r.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') + 'Z'
const path = (g: Geom) => (g.type === 'Polygon' ? (g.coordinates as number[][][]).map(ring).join('') : g.type === 'MultiPolygon' ? (g.coordinates as number[][][][]).map((p) => p.map(ring).join('')).join('') : '')
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export default function CompareMap({ schools, hot = null, onHot }: { schools: School[]; hot?: number | null; onHot?: (id: number | null) => void }) {
  const states = useMemo(() => {
    const topo = statesTopo as unknown as Topology<{ states: GeometryCollection }>
    const fc = feature(topo, topo.objects.states) as unknown as { features: { geometry: Geom; id: string }[] }
    return fc.features.map((f) => ({ id: f.id, d: path(f.geometry) }))
  }, [])
  const raw = schools.map((s, i) => {
    const c = coords[String(s.id)]
    const p = c ? project([c[1], c[0]]) : null
    return p ? { s, i, x: p[0], y: p[1] } : null
  }).filter((p): p is { s: School; i: number; x: number; y: number } => p !== null)
  if (raw.length === 0) return null

  // 보이는 범위 — 학교들이 모여 있으면 확대(최대 약 2.3배), 흩어져 있으면 미국 전체
  const xs = raw.map((p) => p.x), ys = raw.map((p) => p.y)
  const PAD = 95
  const bw = Math.max(...xs) - Math.min(...xs) + PAD * 2, bh = Math.max(...ys) - Math.min(...ys) + PAD * 2
  const vw = Math.min(W, Math.max(420, bw, (bh * W) / H))
  const vh = (vw * H) / W
  const vx = clamp((Math.max(...xs) + Math.min(...xs)) / 2 - vw / 2, 0, W - vw)
  const vy = clamp((Math.max(...ys) + Math.min(...ys)) / 2 - vh / 2, 0, H - vh)
  const k = vw / W // 확대해도 화면에서 같은 크기로 보이게
  const R = 26 * k

  // 로고 자리 — 겹치는 로고끼리 서로 반대쪽으로 조금씩 밀어냄(실제 위치의 방향은 그대로 남음). 실제 위치는 작은 점으로 따로 찍음
  const pos = raw.map((p) => ({ x: p.x, y: p.y }))
  const D = R * 2.15
  for (let it = 0; it < 60; it++) {
    let moved = false
    for (let a = 0; a < pos.length; a++) for (let b = a + 1; b < pos.length; b++) {
      let dx = pos[b].x - pos[a].x, dy = pos[b].y - pos[a].y
      let d = Math.hypot(dx, dy)
      if (d >= D) continue
      if (d < 0.01) { dx = 1; dy = 0.3 * (b - a); d = Math.hypot(dx, dy) } // 같은 자리면 옆으로
      const push = (D - d) / 2 + 0.5
      pos[a].x -= (dx / d) * push; pos[a].y -= (dy / d) * push
      pos[b].x += (dx / d) * push; pos[b].y += (dy / d) * push
      moved = true
    }
    for (const q of pos) { q.x = clamp(q.x, vx + R * 1.2, vx + vw - R * 1.5); q.y = clamp(q.y, vy + R * 1.2, vy + vh - R * 1.5) }
    if (!moved) break
  }
  const pins = raw.map((p, n) => ({ ...p, lx: pos[n].x, ly: pos[n].y, moved: Math.hypot(pos[n].x - p.x, pos[n].y - p.y) > R * 0.5 }))
  const zoomed = vw < W * 0.8
  return (
    <figure data-compare-map data-zoomed={zoomed ? '1' : '0'}>
      <svg viewBox={`${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`} className="w-full rounded-xl" role="img" aria-label={t('비교하는 학교의 위치', 'Where the compared schools are')}>
        {states.map((p) => <path key={p.id} d={p.d} className="map-state" />)}
        {pins.filter((p) => p.moved).map((p) => <line key={p.s.id} x1={p.x} y1={p.y} x2={p.lx} y2={p.ly} stroke={PIN} strokeWidth={1.6 * k} />)}
        {pins.map((p) => <circle key={p.s.id} data-true-pos={p.s.id} cx={p.x} cy={p.y} r={5 * k} fill={PIN} stroke="#fff" strokeWidth={1.5 * k} />)}
        {pins.map(({ s, i, lx, ly }) => (
          <g key={s.id} data-pin={s.id} className="cursor-pointer transition-opacity duration-150" opacity={hot != null && hot !== s.id ? 0.45 : 1}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') onHot?.(s.id) }} onPointerLeave={() => onHot?.(null)}>
            <circle cx={lx} cy={ly} r={R} fill="#fff" stroke={hot === s.id ? '#3b5bfd' : PIN} strokeWidth={(hot === s.id ? 5 : 3.5) * k} />
            <text x={lx} y={ly + 9 * k} textAnchor="middle" fontSize={26 * k} fontWeight={700} fill={PIN}>{i + 1}</text>
            <foreignObject x={lx - 17 * k} y={ly - 17 * k} width={34 * k} height={34 * k}><SchoolLogo schoolId={s.id} name={s.name} size={34 * k} /></foreignObject>
            <circle cx={lx + 21 * k} cy={ly + 19 * k} r={12.5 * k} fill={PIN} stroke="#fff" strokeWidth={2.5 * k} />
            <text x={lx + 21 * k} y={ly + 25 * k} textAnchor="middle" fontSize={17 * k} fontWeight={700} fill="#fff">{i + 1}</text>
          </g>
        ))}
        {pins.filter((p) => p.s.id === hot).map(({ s, lx, ly }) => {
          const name = t(s.name_ko ?? s.name, s.name), place = [s.city, s.state].filter(Boolean).join(', ')
          const w = Math.max(name.length * (/[가-힣]/.test(name) ? 21 : 12), place.length * 11) * k + 30 * k, h = (place ? 64 : 42) * k
          const bx = clamp(lx - w / 2, vx + 4 * k, vx + vw - w - 4 * k), by = ly - R - h - 8 * k < vy ? ly + R + 8 * k : ly - R - h - 8 * k
          return (
            <g key={s.id} data-pin-tip pointerEvents="none">
              <rect x={bx} y={by} width={w} height={h} rx={12 * k} fill="#0f172a" />
              <text x={bx + 15 * k} y={by + 27 * k} fontSize={21 * k} fontWeight={700} fill="#fff">{name}</text>
              {place && <text x={bx + 15 * k} y={by + 51 * k} fontSize={18 * k} fill="#cbd5e1">{place}</text>}
            </g>
          )
        })}
      </svg>
      <figcaption className="mt-1 text-[11px] text-gray-500">{zoomed ? t('학교가 모여 있는 지역만 확대했어요. 작은 점이 실제 위치예요.', 'Zoomed in to where these schools are. The small dot is the exact location.') : t('작은 점이 실제 위치예요. 로고가 겹치면 옆으로 빼고 선으로 이었어요.', 'The small dot is the exact location; overlapping logos are moved aside and linked by a line.')}</figcaption>
    </figure>
  )
}
