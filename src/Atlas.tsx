import { useState, useRef, useEffect, useLayoutEffect, useMemo, memo } from 'react'
import {
  Crosshair,
  Layers3,
  Minus,
  Plus,
  X,
  ChevronDown,
  Expand,
  Shrink,
  ArrowUpRight,
  CornerDownRight,
  Scan,
  Share2,
} from 'lucide-react'
import type { Project, Plaza } from '../docs/CONTRACT'
import { project, unproject } from './projection.mjs'
import { type Atlas, type Point, type Archive, route, useData, Modal } from './common'

const labels: [string, number, number, number?, string?][] = [
  ['New Delhi', 77.21, 28.62],
  ['Mumbai', 72.87, 19.08],
  ['Kolkata', 88.36, 22.57],
  ['Chennai', 80.27, 13.08],
  ['Bengaluru', 77.59, 12.97],
  ['Hyderabad', 78.49, 17.38],
  ['Ahmedabad', 72.58, 23.03],
  ['Nagpur', 79.08, 21.15],
  ['Lucknow', 80.95, 26.85],
  ['Guwahati', 91.74, 26.15],
  ['Jaipur', 75.79, 26.91],
  ['Kochi', 76.27, 9.93],
  ['Pune', 73.86, 18.52],
  ['Chandigarh', 76.78, 30.74],
  ['Bhopal', 77.41, 23.26],
  ['Srinagar', 74.8, 34.08],
  ['Bhubaneswar', 85.82, 20.3],
  ['Patna', 85.14, 25.6],
  ['Ranchi', 85.3, 23.36],
  ['Visakhapatnam', 83.3, 17.7],
  ['Surat', 72.8, 21.17],
  ['Jodhpur', 73.02, 26.24],
  ['Leh', 77.57, 34.16],
  ['Raipur', 81.63, 21.25],
  ['Madurai', 78.12, 9.94],
  ['Indore', 75.85, 22.72, 1.4],
  ['Ludhiana', 75.85, 30.9, 1.4],
  ['Kanpur', 80.35, 26.45, 2],
  ['Varanasi', 82.98, 25.32, 1.2],
  ['Ajmer', 74.64, 26.45, 1.6],
  ['Kota', 75.83, 25.18, 1.6],
  ['Udaipur', 73.68, 24.58, 1.6],
  ['Agra', 78.01, 27.17, 1.2],
  ['Mysuru', 76.63, 12.3, 1.6],
  ['Nashik', 73.79, 19.99, 1.6],
  ['Panaji', 73.82, 15.49, 1.3],
  ['Shimla', 77.17, 31.1, 2],
  ['Amritsar', 74.87, 31.63, 1.3],
  ['Imphal', 93.94, 24.82, 1.4],
  ['Tirupati', 79.42, 13.63, 1.7],
  ['Solapur', 75.91, 17.66, 1.5],
  ['Gwalior', 78.18, 26.21, 2],
  ['Mangaluru', 74.86, 12.91, 1.5],
  ['Thiruvananthapuram', 76.94, 8.52, 1.5],
  ['Dehradun', 78.03, 30.32, 1.5],
  ['Itanagar', 93.61, 27.08, 1.3],
  ['Vijayawada', 80.64, 16.51, 1.5],
  ['Coimbatore', 76.96, 11, 1.3],
  ['Dhaka', 90.41, 23.81, 1.3],
  ['Kathmandu', 85.32, 27.71, 1.3],
  ['Lahore', 74.34, 31.55, 1.3],
  ['PAKISTAN', 68.6, 29.7, 0, 'country'],
  ['CHINA', 90, 33.4, 0, 'country'],
  ['NEPAL', 84.5, 28.5, 0, 'country'],
  ['BHUTAN', 90.5, 27.5, 0, 'country'],
  ['BANGLADESH', 90.5, 23.95, 0, 'country'],
  ['MYANMAR', 96, 20.4, 0, 'country'],
  ['SRI LANKA', 80.9, 7.5, 0, 'country'],
  ['AFGHANISTAN', 66.6, 34.7, 0, 'country'],
  ['Arabian Sea', 67.3, 15.7, 0, 'water'],
  ['Bay of Bengal', 87.9, 14.7, 0, 'water'],
  ['INDIA', 79.3, 22.72, 0, 'nation'],
  ['RAJASTHAN', 72.2, 27.6, 1.05, 'region'],
  ['MAHARASHTRA', 76.2, 19.8, 1.1, 'region'],
  ['MADHYA PRADESH', 78.9, 23.7, 1.1, 'region'],
  ['UTTAR PRADESH', 80.3, 27.8, 1.2, 'region'],
  ['ODISHA', 84.9, 21.12, 1.35, 'region'],
  ['KARNATAKA', 76.3, 15.6, 1.2, 'region'],
  ['TAMIL NADU', 78.3, 10.8, 1.3, 'region'],
  ['GUJARAT', 71, 22.2, 1.25, 'region'],
]
const shields: [string, number, number][] = [
  ['44', 78.87, 19.35],
  ['27', 82.59, 26.85],
  ['48', 73.04, 20.48],
  ['16', 82.15, 17.03],
  ['44', 77.77, 14.7],
  ['48', 75.1, 14.8],
  ['53', 82.72, 21.29],
  ['44', 77.87, 25.3],
  ['27', 71.2, 23.28],
  ['48', 76.45, 28.05],
]
const center = project([81.3, 23.4])
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
const lines = new WeakMap<Project, string>()
const centers = new WeakMap<Project, Point>()
const line = (p: Project) => {
  let value = lines.get(p)
  if (!value) {
    value = 'M' + p.path.map((pt) => project(pt).join(',')).join(' ')
    lines.set(p, value)
  }
  return value
}
function calculateMid(p: Project): Point {
  const vertices = p.path.map(project)
  const length = vertices.slice(1).map(([x, y], i) => Math.hypot(x - vertices[i][0], y - vertices[i][1]))
  let left = length.reduce((a, b) => a + b, 0) / 2
  for (const [i, span] of length.entries()) {
    if (span > 0 && left <= span) {
      return unproject(
        vertices[i].map((n, k) => n + ((vertices[i + 1][k] - n) * left) / span) as Point,
      ) as Point
    }
    left -= span
  }
  return p.path[0]
}
function mid(p: Project): Point {
  let value = centers.get(p)
  if (!value) {
    value = calculateMid(p)
    centers.set(p, value)
  }
  return value
}
function sharedView() {
  const parts = new URLSearchParams(location.search).get('map')?.split(',').map(Number)
  if (!parts || parts.length !== 3 || !parts.every(Number.isFinite)) return
  const [lon, lat, z] = parts
  if (lon < 67 || lon > 99 || lat < 6 || lat > 38 || z < 0.8 || z > 55) return
  const [x, y] = project([lon, lat])
  return { x, y, z }
}
function bounds(points: Point[]) {
  const coords = points.map((p) => project(p)),
    xs = coords.map((p) => p[0]),
    ys = coords.map((p) => p[1])
  const dx = Math.max(...xs) - Math.min(...xs),
    dy = Math.max(...ys) - Math.min(...ys)
  return { x: Math.min(...xs) + dx / 2, y: Math.min(...ys) + dy / 2, dx, dy }
}
type Layers = {
  highways: boolean
  express: boolean
  state: boolean
  construction: boolean
  projects: boolean
  plazas: boolean
  reference: boolean
  terrain: boolean
}
const defaults: Layers = {
  highways: true,
  express: true,
  state: true,
  construction: false,
  projects: true,
  plazas: true,
  reference: false,
  terrain: true,
}
const layerNames: Record<keyof Layers, string> = {
  highways: 'National highways',
  express: 'Expressways',
  state: 'State highways',
  construction: 'Under construction',
  projects: 'Project sections',
  plazas: 'Toll plazas',
  reference: 'Historical plaza locations',
  terrain: 'Terrain shading',
}
const Base = memo(({ atlas: a, layers: l }: { atlas: Atlas; layers: Layers }) => (
  <g className="basemap">
    <path d={a.land} fill="#f1f1e9" stroke="#c4ccc5" strokeWidth=".85" vectorEffect="non-scaling-stroke" />
    <path d={a.india} fill="#fcfbf5" stroke="#aeb9b4" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    {l.terrain && <image href="/relief.webp" x={0} y={0} width="5625" height="5625" opacity=".53" />}
    <path d={a.rivers} className="rivers" />
    {l.highways && (
      <>
        <path d={a.secondary} className="minor" />
        <path d={a.primary} className="casing" />
        <path d={a.primary} className="major" />
      </>
    )}
    {l.express && <path d={a.express} className="express" />}
    {l.state && <path d={a.state} className="state" />}
    {l.construction && <path d={a.construction} className="construction" />}
  </g>
))
export function MapDefs() {
  const { atlas } = useData()
  return atlas ? (
    <svg className="defs" aria-hidden="true">
      <defs>
        <g id="small-map">
          <Base atlas={atlas} layers={defaults} />
        </g>
      </defs>
    </svg>
  ) : null
}
export const MiniMap = memo(function MiniMap({
  road,
  place,
  big = false,
}: {
  road: Project
  place?: Point
  big?: boolean
}) {
  const { x, y, dx, dy } = bounds(road.path)
  const w = Math.max(dx * 1.5, dy * (big ? 2.6 : 2), 38),
    h = w * (big ? 0.55 : 0.77)
  return (
    <svg
      className={'mini-map' + (big ? ' big' : '')}
      viewBox={[x - w / 2, y - h / 2, w, h].join(' ')}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <use href="#small-map" />
      <path d={line(road)} className="swatch-border" />
      <path d={line(road)} className="swatch-path" />
      {[road.path[0], road.path.at(-1)!].map((pt, i) => (
        <circle
          key={i}
          cx={project(pt)[0]}
          cy={project(pt)[1]}
          r={w * (big ? 0.016 : 0.038)}
          fill="#fff"
          stroke="#1549cb"
          strokeWidth={w * (big ? 0.007 : 0.02)}
        />
      ))}
      {place && (
        <circle
          cx={project(place)[0]}
          cy={project(place)[1]}
          r={w * (big ? 0.022 : 0.05)}
          fill="#f87532"
          stroke="#fff"
          strokeWidth={w * 0.01}
        />
      )}
    </svg>
  )
})

export function AtlasMap({
  roads,
  plazas,
  hover,
  focus,
  expanded,
  expand,
  archiveMode,
  historyRows,
}: {
  roads: Project[]
  plazas: Plaza[]
  hover: string
  focus: string
  expanded: boolean
  expand: () => void
  archiveMode: boolean
  historyRows: Archive[]
}) {
  const { atlas, archive } = useData()
  const box = useRef<HTMLDivElement>(null)
  const [[w, h], size] = useState([900, 800])
  const initial = useRef(sharedView())
  const [view, move] = useState(initial.current ?? { x: center[0], y: center[1], z: 1 })
  const camera = useRef(view)
  const frame = useRef(0)
  const [share, setShare] = useState('')
  const [copied, setCopied] = useState(false)
  const [show, setShow] = useState(''),
    [layers, toggle] = useState(defaults)
  const [tip, setTip] = useState(''),
    [pinned, pin] = useState(''),
    [credits, setCredits] = useState(false)
  const active = pinned || tip || hover
  const drag = useRef<{ x: number; y: number; z: number; px: number; py: number; dist?: number } | undefined>(
    undefined,
  )
  const fingers = useRef(new Map<number, Point>())
  const dragged = useRef(false)
  const s0 = Math.min(w / 3270, h / 3460),
    s = s0 * view.z
  const sx = (x: number) => (x - view.x) * s + w / 2,
    sy = (y: number) => (y - view.y) * s + h / 2
  const screen = (pt: Point) => {
    const [x, y] = project(pt)
    return [sx(x), sy(y)]
  }
  const update = (x: number, y: number, z: number) => {
    camera.current = { x: clamp(x, 1190, 4180), y: clamp(y, 1650, 4970), z: clamp(z, 0.8, 55) }
    if (!frame.current)
      frame.current = requestAnimationFrame(() => {
        frame.current = 0
        move(camera.current)
      })
  }
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  function zoom(k: number, ax = w / 2, ay = h / 2) {
    const before = camera.current
    const z = clamp(before.z * k, 0.8, 55)
    const diff = (1 / before.z - 1 / z) / s0
    update(before.x + (ax - w / 2) * diff, before.y + (ay - h / 2) * diff, z)
  }
  function reset() {
    pin('')
    setTip('')
    update(center[0], center[1], 1)
  }
  function fit(points: Point[]) {
    if (!points.length) return
    const { x, y, dx, dy } = bounds(points)
    update(x, y, Math.min(25, w / (s0 * (dx + 65) * 1.35), h / (s0 * (dy + 65) * 1.35)))
  }
  const currentZoom = useRef(zoom)
  currentZoom.current = zoom
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([r]) => {
      if (r.contentRect.width && r.contentRect.height) size([r.contentRect.width, r.contentRect.height])
    })
    obs.observe(box.current!)
    return () => obs.disconnect()
  }, [])
  useEffect(() => {
    const el = box.current!
    const wheel = (e: WheelEvent) => {
      if ((e.target as Element).closest('button,.layers,.popover,.legend')) return
      e.preventDefault()
      const r = el.getBoundingClientRect()
      currentZoom.current(
        Math.exp(-clamp(e.deltaY, -160, 160) * 0.002),
        e.clientX - r.left,
        e.clientY - r.top,
      )
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  const focusPoints = useMemo(
    () => [
      ...roads.filter((r) => r.id === focus).flatMap((r) => r.path),
      ...[...plazas, ...archive].filter((p) => p.id === focus).map((p) => p.point),
    ],
    [focus, roads, plazas, archive],
  )
  useEffect(() => {
    pin('')
    setTip('')
    if (focusPoints.length) {
      const { x, y, dx, dy } = bounds(focusPoints)
      update(x, y, Math.min(20, w / (s0 * (dx + 65) * 1.6), h / (s0 * (dy + 65) * 1.6)))
      if (focus) {
        pin(focus)
        if (roads.some((r) => r.id === focus)) toggle((l) => ({ ...l, projects: true }))
        else if (plazas.some((t) => t.id === focus)) toggle((l) => ({ ...l, plazas: true }))
      }
    } else if (!initial.current) reset()
    initial.current = undefined
  }, [focus, focusPoints.length])
  const refs = archiveMode ? historyRows : layers.reference ? archive : []
  const objects = [...(layers.projects ? roads : []), ...(layers.plazas ? plazas : []), ...refs]
  const item = objects.find((o) => o.id === active)
  const locationOf = (o: Project | Plaza | Archive) => ('point' in o ? o.point : mid(o))
  const [tx, ty] = item ? screen(locationOf(item)) : [0, 0]
  const mark = (id: string) => ({
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse' && !drag.current) setTip(id)
    },
    onPointerLeave: () => setTip(''),
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation()
      if (!dragged.current) {
        pin(id)
        setShow('')
      }
    },
  })
  const displayArchive = refs.filter((p) => {
    const [x, y] = screen(p.point)
    return x > 0 && x < w && y > 0 && y < h
  })
  const groups: { items: Plaza[]; x: number; y: number }[] = []
  for (const plaza of layers.plazas ? plazas : []) {
    const [x, y] = screen(plaza.point)
    if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue
    const nearby =
      view.z < 3 && plaza.id !== active
        ? groups.find((g) => !g.items.some((p) => p.id === active) && Math.hypot(g.x - x, g.y - y) < 30)
        : undefined
    if (nearby) {
      nearby.x = (nearby.x * nearby.items.length + x) / (nearby.items.length + 1)
      nearby.y = (nearby.y * nearby.items.length + y) / (nearby.items.length + 1)
      nearby.items.push(plaza)
    } else groups.push({ items: [plaza], x, y })
  }
  const km = (111.32 * Math.cos((unproject([view.x, view.y])[1] * Math.PI) / 180)) / (s * 100)
  const scale = [1, 2, 5, 10, 20, 50, 100, 200, 300, 500, 1000].filter((k) => k < km * 105).at(-1) || 1
  const occupied: number[][] = []
  const avoid = (x: number, y: number, b: number, a: number) => {
    if (
      x + b < 0 ||
      x - b > w ||
      y + a < 0 ||
      y - a > h ||
      occupied.some(([xx, yy, ww, hh]) => Math.abs(x - xx) < ww + b && Math.abs(y - yy) < hh + a)
    )
      return true
    occupied.push([x, y, b, a])
    return false
  }
  for (const point of [
    ...(layers.plazas ? plazas.map((p) => p.point) : []),
    ...(layers.projects ? roads.map(mid) : []),
  ]) {
    const [x, y] = screen(point)
    occupied.push([x, y, 6, 6])
  }
  const placeLabels = labels.map(([text, lon, lat, min, kind], i) => {
    if ((min && view.z < min) || (view.z > 2.8 && kind === 'nation')) return
    const [x, y] = screen([lon, lat])
    const offset = [
      'Mumbai',
      'Bengaluru',
      'Kochi',
      'Ahmedabad',
      'Srinagar',
      'New Delhi',
      'Surat',
      'Madurai',
      'Jaipur',
      'Pune',
      'Mangaluru',
    ].includes(text)
      ? -1
      : 1
    const half =
      text.length * (kind === 'nation' ? 7.8 : kind === 'water' ? 5.2 : kind === 'country' ? 4.1 : 3.35)
    const gap = half + 6
    const positions = kind
      ? kind === 'nation'
        ? [
            [0, 0],
            [30, 0],
            [55, -5],
            [-20, -16],
            [35, -15],
          ]
        : [[0, 0]]
      : [
          [offset * gap, 0],
          [-offset * gap, 0],
          [0, 14],
          [0, -14],
          [offset * gap, -14],
          [offset * gap, 14],
        ]
    if (!kind && i < 8) positions.push([0, 21], [0, -21], [offset * (gap + 11), 3], [-offset * (gap + 11), 3])
    if (i === 0) positions.push([-gap - 13, 12], [0, 29], [-gap - 8, 20])
    const fit = positions.find(([dx, dy]) => !avoid(x + dx, y + dy, half + 2, 8))
    if (!fit) return
    const [dx, dy] = fit
    return (
      <g
        key={text}
        transform={'translate(' + x + ' ' + y + ')'}
        className={kind || 'city' + (i < 8 ? ' capital' : '')}
      >
        {!kind && <circle r={i === 0 ? 3.7 : i < 8 ? 2.8 : 2.2} />}
        <text x={dx} y={dy + 4} textAnchor="middle">
          {text}
        </text>
      </g>
    )
  })
  const handleKey = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return
    const steps: Record<string, Point> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }
    if (steps[e.key]) {
      e.preventDefault()
      const [x, y] = steps[e.key]
      update(view.x + (x * 80) / s, view.y + (y * 80) / s, view.z)
    }
    if (e.key === '+' || e.key === '=') zoom(1.5)
    if (e.key === '-') zoom(1 / 1.5)
    if (e.key === 'Home') reset()
    if (e.key === 'Escape') {
      pin('')
      setShow('')
    }
  }
  return (
    <div
      className="atlas"
      ref={box}
      tabIndex={0}
      role="region"
      aria-label="India road map. Use arrow keys to pan, plus and minus to zoom, Home to reset. All projects and plazas are listed in the explorer."
      onKeyDown={handleKey}
    >
      {!atlas && <div className="map-error">Map data unavailable. Use the results list or reload.</div>}
      {atlas && (
        <svg
          width="100%"
          height="100%"
          aria-hidden="true"
          className="map-canvas"
          onDoubleClick={(e) => {
            e.preventDefault()
            const rect = e.currentTarget.getBoundingClientRect()
            zoom(2, e.clientX - rect.left, e.clientY - rect.top)
          }}
          onPointerDown={(e) => {
            dragged.current = false
            fingers.current.set(e.pointerId, [e.clientX, e.clientY])
            const [a, b] = [...fingers.current.values()]
            drag.current = {
              ...camera.current,
              px: b ? (a[0] + b[0]) / 2 : e.clientX,
              py: b ? (a[1] + b[1]) / 2 : e.clientY,
              dist: b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0,
            }
          }}
          onPointerMove={(e) => {
            const start = drag.current
            if (!start || !fingers.current.has(e.pointerId)) return
            fingers.current.set(e.pointerId, [e.clientX, e.clientY])
            const [a, b] = [...fingers.current.values()]
            if (b && start.dist) {
              const len = Math.hypot(b[0] - a[0], b[1] - a[1])
              const rect = e.currentTarget.getBoundingClientRect()
              const z = clamp((start.z * len) / start.dist, 0.8, 55)
              const mx = (a[0] + b[0]) / 2 - rect.left - w / 2,
                my = (a[1] + b[1]) / 2 - rect.top - h / 2
              update(
                start.x + (start.px - rect.left - w / 2) / (s0 * start.z) - mx / (s0 * z),
                start.y + (start.py - rect.top - h / 2) / (s0 * start.z) - my / (s0 * z),
                z,
              )
              dragged.current = true
              return
            }
            const dx = e.clientX - start.px,
              dy = e.clientY - start.py
            if (Math.abs(dx) + Math.abs(dy) < 4) return
            e.currentTarget.setPointerCapture(e.pointerId)
            dragged.current = true
            setTip('')
            pin('')
            update(start.x - dx / (s0 * start.z), start.y - dy / (s0 * start.z), start.z)
          }}
          onPointerUp={(e) => {
            fingers.current.delete(e.pointerId)
            const left = [...fingers.current.values()][0]
            drag.current = left ? { ...camera.current, px: left[0], py: left[1] } : undefined
          }}
          onPointerCancel={() => {
            drag.current = undefined
            fingers.current.clear()
          }}
          onPointerLeave={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
              drag.current = undefined
              fingers.current.delete(e.pointerId)
            }
          }}
          onClick={() => {
            pin('')
            setShow('')
          }}
        >
          <g
            style={{ willChange: 'transform' }}
            transform={'translate(' + sx(0) + ' ' + sy(0) + ') scale(' + s + ')'}
          >
            <Base atlas={atlas} layers={layers} />
            {layers.projects &&
              roads.map((p) => (
                <g key={p.id} {...mark(p.id)} className={'segment' + (p.id === active ? ' chosen' : '')}>
                  <path d={line(p)} className="edge" />
                  <path d={line(p)} className="core" />
                  <path d={line(p)} className="hit" />
                </g>
              ))}
          </g>
          <g className="places">{placeLabels}</g>
          {layers.highways &&
            s > 0.14 &&
            shields.map(([no, lon, lat]) => {
              const [x, y] = screen([lon, lat])
              return avoid(x, y, 16, 10) ? null : (
                <g key={lon} className="shield" transform={'translate(' + x + ' ' + y + ')'}>
                  <rect x="-17" y="-8" width="34" height="16" rx="4" />
                  <text y="3.5" textAnchor="middle">
                    NH {no}
                  </text>
                </g>
              )
            })}
          <g className="archive">
            {displayArchive.map((p) => {
              const [x, y] = screen(p.point)
              return (
                <circle
                  key={p.id}
                  cx={x}
                  cy={y}
                  r={active === p.id ? 8 : view.z > 2 ? 4.5 : 2.8}
                  {...mark(p.id)}
                />
              )
            })}
          </g>
          {layers.projects &&
            roads.map((p) => {
              const [x, y] = screen(mid(p))
              return (
                <g
                  className={'road-point' + (active === p.id ? ' is-active' : '')}
                  key={p.id}
                  transform={'translate(' + x + ' ' + y + ')'}
                  {...mark(p.id)}
                >
                  <circle className="aura" r={active === p.id ? 19 : 11} />
                  <circle className="dot" r={active === p.id ? 8 : 5} />
                </g>
              )
            })}
          {groups.map(({ items, x, y }) => {
            const p = items[0]
            if (items.length > 1)
              return (
                <g
                  key={'cluster-' + p.id}
                  className="toll-cluster"
                  transform={'translate(' + x + ' ' + y + ')'}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (!dragged.current) fit(items.map((p) => p.point))
                  }}
                >
                  <circle r={17} />
                  <text y={4} textAnchor="middle">
                    {items.length}
                  </text>
                  <title>{items.length} toll plazas. Click to zoom in.</title>
                </g>
              )
            return (
              <g
                key={p.id}
                transform={'translate(' + x + ' ' + y + ')'}
                className={'toll-point ' + p.precision + (active === p.id ? ' is-active' : '')}
                {...mark(p.id)}
              >
                <circle r={active === p.id ? 13 : 9} className="halo" />
                <circle r={active === p.id ? 8 : view.z > 2 ? 6.5 : 5} />
              </g>
            )
          })}
        </svg>
      )}
      {item && tx > 0 && ty > 0 && tx < w && ty < h && (
        <div
          className={'popover floating' + (pinned ? ' pinned' : '')}
          style={{ left: clamp(tx - 117, 8, w - 250), top: ty > 158 ? ty - 144 : ty + 15 }}
        >
          {pinned && (
            <button
              className="icon"
              aria-label="Dismiss selection"
              onClick={() => {
                pin('')
                setTip('')
              }}
            >
              <X size={14} />
            </button>
          )}
          <small>
            {'path' in item ? item.highway : 'projectId' in item ? 'Toll plaza' : 'Historical location'} ·{' '}
            {'precision' in item ? item.precision : 'approximate'}
          </small>
          <strong>{item.name}</strong>
          {'path' in item && (
            <small>
              {item.lengthKm ? item.lengthKm + ' km · ' : ''}
              {item.status}
            </small>
          )}
          {pinned && (
            <button className="text-btn" onClick={() => fit('path' in item ? item.path : [item.point])}>
              Zoom to selection <Scan size={14} />
            </button>
          )}
          <a
            className="text-btn"
            href={route('path' in item ? 'road' : 'projectId' in item ? 'plaza' : 'location', item.id)}
          >
            View details <ArrowUpRight size={15} />
          </a>
        </div>
      )}
      <div className="map-top">
        <button
          className="floating layer-btn"
          aria-expanded={show === 'layers'}
          onClick={() => setShow(show === 'layers' ? '' : 'layers')}
        >
          <Layers3 size={17} />
          Layers <ChevronDown size={14} />
        </button>
        <button
          className="floating icon expand"
          aria-label={expanded ? 'Show results' : 'Expand map'}
          onClick={expand}
        >
          {expanded ? <Shrink /> : <Expand />}
        </button>
      </div>
      {show === 'layers' && (
        <section className="layers floating">
          <div className="spread">
            <strong>Map layers</strong>
            <button className="icon" onClick={() => setShow('')} aria-label="Close layers">
              <X />
            </button>
          </div>
          {(Object.keys(layers) as (keyof Layers)[]).map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={(archiveMode && k === 'reference') || layers[k]}
                disabled={archiveMode && k === 'reference'}
                onChange={() => toggle({ ...layers, [k]: !layers[k] })}
              />
              {layerNames[k]}
            </label>
          ))}
          <small>
            Network snapshot from 2024. Plaza locations in the historical layer may be out of date.
          </small>
          <button className="text-btn" onClick={() => toggle(defaults)}>
            Restore defaults
          </button>
        </section>
      )}
      <div className="map-tools">
        <button
          className="floating icon"
          aria-label="Fit results"
          title="Fit results"
          onClick={() =>
            fit([...roads.flatMap((r) => r.path), ...plazas.map((p) => p.point), ...refs.map((p) => p.point)])
          }
        >
          <Scan />
        </button>
        <button
          className="floating icon"
          aria-label="Share map view"
          title="Share map view"
          onClick={async () => {
            const [lon, lat] = unproject([camera.current.x, camera.current.y])
            const url = new URL(location.href)
            url.searchParams.set(
              'map',
              [lon.toFixed(5), lat.toFixed(5), camera.current.z.toFixed(3)].join(','),
            )
            url.hash = '/explore'
            setShare(url.href)
            setCopied(false)
            try {
              await navigator.clipboard.writeText(url.href)
              setCopied(true)
            } catch {
              /* The selectable link also works without clipboard access. */
            }
          }}
        >
          <Share2 />
        </button>
        <button className="floating icon" aria-label="Fit India" title="Fit India" onClick={reset}>
          <Crosshair />
        </button>
        <div className="floating">
          <button className="icon" aria-label="Zoom in" onClick={() => zoom(1.6)}>
            <Plus />
          </button>
          <button className="icon" aria-label="Zoom out" onClick={() => zoom(0.625)}>
            <Minus />
          </button>
        </div>
      </div>
      {share && (
        <div className="map-share floating">
          <label>
            {copied ? 'Map link copied' : 'Copy this map link'}
            <input aria-label="Map link" readOnly value={share} onFocus={(e) => e.target.select()} />
          </label>
          <button className="icon" aria-label="Close map link" onClick={() => setShare('')}>
            <X size={16} />
          </button>
        </div>
      )}
      <div className="legend floating">
        <button onClick={() => setShow(show === 'legend' ? '' : 'legend')} aria-expanded={show !== 'legend'}>
          Map legend
          <ChevronDown size={14} />
        </button>
        {show !== 'legend' && (
          <div className="keys">
            {layers.highways && (
              <span>
                <i className="key highways" />
                Major highways
              </span>
            )}
            {layers.express && (
              <span>
                <i className="key expressway" />
                Expressways
              </span>
            )}
            {layers.projects && (
              <span>
                <i className="key project" />
                Project sections
              </span>
            )}
            {layers.plazas && (
              <span>
                <i className="key toll" />
                Toll plazas
              </span>
            )}
            {layers.state && view.z > 1.6 && (
              <span>
                <i className="key state" />
                State highways
              </span>
            )}
            {layers.construction && (
              <span>
                <i className="key build" />
                Under construction
              </span>
            )}
            {(layers.reference || archiveMode) && (
              <span>
                <i className="key old" />
                Historical locations
              </span>
            )}
          </div>
        )}
      </div>
      <div className="scale" style={{ width: scale / km }}>
        {scale} km
      </div>
      <button className="credits" onClick={() => setCredits(true)}>
        Map sources · Approximate routes
      </button>
      {credits && (
        <Modal title="About the map" onClose={() => setCredits(false)}>
          <p>
            Project paths connect approximate landmarks. Hollow orange markers indicate approximate plazas.
            Solid orange markers have documentary location checks. These are not field surveys. Zoom in to
            separate nearby features.
          </p>
          <p>
            Blue lines emphasise selected national highways. Fine lines provide network context. Expressway
            and state-road coverage is partial. Layers reflect source classifications at the time of
            compilation. They cannot establish current operating status.
          </p>
          <p>
            Basemap derived from Survey of India state geometry, MoRTH via GatiShakti, Natural Earth and
            Mapzen elevation data. Illustrative use only. See the source register for credits and dates.
          </p>
          <a className="text-btn" href="#/sources" onClick={() => setCredits(false)}>
            <CornerDownRight />
            Source register
          </a>
        </Modal>
      )}
    </div>
  )
}
