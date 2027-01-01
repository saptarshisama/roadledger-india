import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownUp,
  Building2,
  ChevronRight,
  CircleHelp,
  CircleParking,
  Database,
  List,
  Map as MapIcon,
  MapPin,
  MapPinOff,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import type { Project, Organization, Plaza } from '../docs/CONTRACT'
import { AtlasMap, MiniMap } from './Atlas'
import {
  useData,
  route,
  states,
  normalize,
  netcNumber,
  unique,
  Modal,
  Select,
  RoadNumber,
  type Archive,
  type AppData,
} from './common'
import { eligible } from './finance.mjs'

const options = ['Roads', 'Toll plazas', 'Companies'] as const
type Tab = (typeof options)[number]
const blank = {
  state: '',
  highway: '',
  category: '',
  model: '',
  status: '',
  operator: '',
  concessionaire: '',
  cost: '',
  toll: '',
  expiry: '',
  data: '',
}
type Filters = typeof blank
const isCar = (vehicle: string) => /\bcar\b/i.test(vehicle)
export function filterRecords(d: AppData, f: Filters, query: string) {
  const q = normalize(query)
  const code = netcNumber(query)
  const matches = (parts: (string | undefined)[]) =>
    !query.trim() || (q.length > 0 && parts.some((p) => p && normalize(p).includes(q)))
  const orgName = (id: string) => d.organizations.find((o) => o.id === id)?.name
  const projectMatch = (r: Project) =>
    matches([r.name, r.id, r.start, r.end, r.highway, r.category, ...r.states, r.model, r.scope, r.status])
  const byProject = (r: Project) => d.plazas.filter((p) => p.projectId === r.id)
  const links = new Map(
    d.projects.map((r) => {
      const subjects = new Set([r.id, ...byProject(r).map((t) => t.id)])
      const direct = d.relationships.filter((a) => subjects.has(a.subject))
      const orgs = new Set(direct.map((a) => a.organizationId))
      const parents = d.relationships.filter(
        (a) => orgs.has(a.subject) && ['parent', 'trust'].includes(a.role),
      )
      return [r.id, [...direct, ...parents]]
    }),
  )
  const linked = (r: Project) => links.get(r.id) ?? []
  const rates = (p: Plaza) => d.rates.filter((t) => t.subject === p.id)
  const available = (id: string) => d.facts.filter((a) => a.subject === id)
  const priceMatches = (p: Plaza) =>
    !f.toll ||
    rates(p).some((t) => isCar(t.vehicle) && eligible(t.status) && Number(t.amount) <= Number(f.toll))
  const candidates = d.projects.filter((r) => {
    const disclosures = available(r.id),
      sites = byProject(r)
    if (
      (f.state && !r.states.includes(f.state)) ||
      (f.highway && r.highway !== f.highway) ||
      (f.category && r.category !== f.category) ||
      (f.model && r.model !== f.model) ||
      (f.status && r.status !== f.status)
    )
      return false
    if (f.expiry && (!r.concessionEnd || r.concessionEnd.slice(0, 4) > f.expiry)) return false
    if (
      f.cost &&
      !disclosures.some(
        (a) => a.metric === 'constructionCost' && eligible(a.status) && Number(a.amount) <= Number(f.cost),
      )
    )
      return false
    if (f.toll && !sites.some(priceMatches)) return false
    if (f.operator && !linked(r).some((a) => a.role === 'operator' && a.organizationId === f.operator))
      return false
    if (
      f.concessionaire &&
      !linked(r).some((a) => a.role === 'concessionaire' && a.organizationId === f.concessionaire)
    )
      return false
    switch (f.data) {
      case 'cost':
        return disclosures.some((a) => a.metric.endsWith('Cost'))
      case 'finance':
        return disclosures.some((a) =>
          ['debt', 'equity', 'grant', 'privateContribution', 'publicContribution'].includes(a.metric),
        )
      case 'revenue':
        return disclosures.some((a) => a.metric === 'grossToll' || a.metric === 'tollRevenue')
      case 'tariffs':
        return (
          sites.some((p) => rates(p).some((t) => eligible(t.status))) ||
          !!d.matrices?.some((m) => m.subject === r.id) ||
          !!d.schedules?.some((s) => s.kind === 'notice' && sites.some((p) => p.id === s.subject))
        )
      case 'rights':
        return linked(r).some((link) => link.role === 'collectionRight' || link.role === 'collector')
      case 'agency':
        return linked(r).some((link) => link.role === 'collectionAgency')
      case 'dates':
        return Boolean(r.concessionEnd)
      case 'verified':
        return sites.some((p) => p.precision === 'verified')
      default:
        return true
    }
  })
  const plazaMatch = (p: Plaza) =>
    code
      ? p.directory?.code === code
      : matches([
          p.name,
          p.id,
          p.location,
          p.state,
          p.directory?.code ?? '',
          p.directory?.name ?? '',
          p.directory?.district ?? '',
        ])
  const roads = candidates.filter(
    (r) =>
      projectMatch(r) ||
      byProject(r).some(plazaMatch) ||
      matches(linked(r).map((a) => orgName(a.organizationId))),
  )
  const plazas = d.plazas.filter(
    (p) =>
      roads.some((r) => r.id === p.projectId) &&
      (!code || p.directory?.code === code) &&
      priceMatches(p) &&
      (!f.state || p.state === f.state),
  )
  const orgs = d.organizations.filter((o) => {
    const relevant = candidates.filter((r) => linked(r).some((a) => a.organizationId === o.id))
    if (Object.values(f).some(Boolean) && !relevant.length) return false
    return (
      matches([o.name, o.id, o.kind]) ||
      relevant.some((r) => projectMatch(r) || byProject(r).some(plazaMatch))
    )
  })
  const historical = d.archive.filter(
    (p) =>
      (!f.state || p.state === f.state) &&
      (!f.highway || p.highway === f.highway) &&
      matches([p.name, p.district, p.section, p.highway, p.state]),
  )
  return { roads, plazas, orgs, historical }
}
function FilterPanel({
  value,
  apply,
  close,
}: {
  value: Filters
  apply: (v: Filters) => void
  close: () => void
}) {
  const d = useData()
  const [f, update] = useState(value)
  const vals = (k: 'model' | 'category' | 'status' | 'highway') => unique(d.projects.map((p) => p[k])).sort()
  const agencies = (role: string) =>
    d.organizations
      .filter((o) => d.relationships.some((r) => r.role === role && r.organizationId === o.id))
      .map((o) => [o.id, o.name] as [string, string])
  const props = (k: keyof Filters) => ({ value: f[k], set: (v: string) => update({ ...f, [k]: v }) })
  const fields: [keyof Filters, string, (string | [string, string])[]][] = [
    ['state', 'State', states(d.projects)],
    ['highway', 'Highway number', vals('highway')],
    ['category', 'Road category', vals('category')],
    ['model', 'Funding model', vals('model')],
    ['status', 'Project status', vals('status')],
    [
      'data',
      'Available data',
      [
        ['cost', 'Cost reported'],
        ['revenue', 'Toll collections'],
        ['finance', 'Financing'],
        ['tariffs', 'Authority schedule, any date'],
        ['rights', 'Documented collection right'],
        ['agency', 'Named historical agency'],
        ['dates', 'Scheduled expiry'],
        ['verified', 'Verified plaza coordinates'],
      ],
    ],
    ['operator', 'Operating company', agencies('operator')],
    ['concessionaire', 'Concessionaire', agencies('concessionaire')],
  ]
  const n = filterRecords(d, f, '').roads.length
  return (
    <Modal title="Filter projects" onClose={close} wide>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          apply(f)
        }}
      >
        <div className="form-grid">
          {fields.map(([key, label, list]) => (
            <label key={key}>
              {label}
              <Select label={label} options={list} all="Any" {...props(key)} />
            </label>
          ))}
          {(
            [
              ['expiry', 'Scheduled expiry by year'],
              ['cost', 'Max construction cost (₹ cr)'],
              ['toll', 'Max reported car toll (₹)'],
            ] as const
          ).map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                type="number"
                step={k === 'expiry' ? 1 : '0.01'}
                min={k === 'expiry' ? 1900 : 0}
                max={k === 'expiry' ? 2300 : 999999999}
                placeholder="Any"
                value={f[k]}
                onChange={(e) => props(k).set(e.target.value)}
              />
            </label>
          ))}
        </div>
        <p className="muted">
          Filters use documented roles and scheduled dates. Car tolls cover any reported single trip in the
          catalogue, including past rates. Estimated fares and unknown values are excluded. Construction cost
          requires a construction-only disclosure.
        </p>
        <div className="spread">
          <button className="text-btn" type="button" onClick={() => update(blank)}>
            Reset filters
          </button>
          <button className="primary">Apply filters · {n} roads</button>
        </div>
      </form>
    </Modal>
  )
}
export default function Explorer({ target }: { target: string }) {
  const d = useData()
  const [query, setQuery] = useState(''),
    [f, setF] = useState(blank),
    [tab, setTab] = useState<Tab>('Roads')
  const [modal, filters] = useState(false),
    [sort, order] = useState(''),
    [hover, setHover] = useState('')
  const [expanded, expand] = useState(false),
    [onMap, setMap] = useState(!!target),
    [historic, setHistoric] = useState(false)
  const [limit, more] = useState(40)
  const [focus, setFocus] = useState(target)
  const input = useRef<HTMLInputElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const archiveMode = historic && tab === 'Toll plazas'
  const reset = () => {
    setQuery('')
    setF(blank)
    setFocus('')
  }
  const result = useMemo(() => filterRecords(d, f, query), [d, f, query])
  const { roads, orgs, plazas, historical } = result
  const count = Object.values(f).filter(Boolean).length
  const changeTab = (next: Tab) => {
    setTab(next)
    order('')
    setHover('')
    if (next !== 'Toll plazas') setHistoric(false)
  }
  const isRoad = (r: Project | Plaza | Organization | Archive): r is Project => 'path' in r
  const rows: (Project | Plaza | Organization | Archive)[] =
    tab === 'Roads' ? [...roads] : tab === 'Companies' ? orgs : archiveMode ? historical : plazas
  if (sort === 'name') rows.sort((a, b) => a.name.localeCompare(b.name))
  if (sort === 'length')
    rows.sort(
      (a, b) => (isRoad(b) ? Number(b.lengthKm || -1) : 0) - (isRoad(a) ? Number(a.lengthKm || -1) : 0),
    )
  if (sort === 'end')
    rows.sort((a, b) =>
      (isRoad(a) ? (a.concessionEnd ?? 'z') : '').localeCompare(isRoad(b) ? (b.concessionEnd ?? 'z') : ''),
    )
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        input.current?.getClientRects().length &&
        !modal &&
        !document.querySelector('dialog[open]') &&
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault()
        expand(false)
        setMap(false)
        setTimeout(() => input.current?.focus(), 10)
      }
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [modal])
  useEffect(() => {
    scroll.current?.scrollTo(0, 0)
    more(40)
    setHover('')
  }, [query, f, tab, sort, historic])
  useEffect(() => {
    if (!target) return
    reset()
    setFocus(target)
    setMap(true)
    setHistoric(target.startsWith('gis-'))
    if (target.startsWith('gis-')) setTab('Toll plazas')
    else if (d.plazas.some((p) => p.id === target)) setTab('Toll plazas')
    else setTab('Roads')
  }, [target])
  function search(text: string) {
    setQuery(text)
    setFocus('')
    if (!text.trim() || archiveMode) return
    const r = filterRecords(d, f, text)
    if (netcNumber(text) && r.plazas.length) {
      changeTab('Toll plazas')
      return
    }
    const direct = (item: { name: string; id: string }) =>
      [item.name, item.id].some((s) => normalize(s).includes(normalize(text)))
    if (r.orgs.some(direct) && !r.roads.some(direct) && !r.plazas.some(direct)) changeTab('Companies')
    else if (r.plazas.some(direct) && !r.roads.some(direct)) changeTab('Toll plazas')
    else if (
      r.roads.length &&
      (!r.orgs.length ||
        (tab === 'Companies' && !r.orgs.some(direct)) ||
        (tab === 'Toll plazas' && !r.plazas.length))
    )
      changeTab('Roads')
  }
  const historicSwitch = (
    <button
      className="text-btn"
      onClick={() => {
        setF(blank)
        setHistoric(!historic)
        changeTab('Toll plazas')
        setFocus('')
      }}
    >
      {historic ? 'Show reviewed plazas' : 'Search historical locations'} <ChevronRight size={14} />
    </button>
  )
  const roadView = roads
  return (
    <div className={'explorer' + (expanded ? ' expanded' : '') + (onMap ? ' map-view' : '')}>
      <aside className="sidebar" aria-label="Browse records">
        <div className="filters">
          <div className="heading-row">
            <h1>Road explorer</h1>
            <button className="icon help" onClick={() => d.cite(['about'])} aria-label="How to explore">
              <CircleHelp />
            </button>
          </div>
          <div className="search">
            <Search size={19} />
            <input
              type="search"
              ref={input}
              placeholder="Search roads, tolls, companies…"
              aria-label="Search roads, tolls, companies"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {query ? (
              <button className="icon" aria-label="Clear search" onClick={() => search('')}>
                <X />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
          <div className="quick">
            <Select
              label="Filter state"
              all="All states"
              value={f.state}
              options={archiveMode ? unique(d.archive.map((p) => p.state)).sort() : states(d.projects)}
              set={(v) => {
                setF({ ...f, state: v })
                setFocus('')
              }}
            />
            {!archiveMode && (
              <>
                <Select
                  label="Filter funding model"
                  all="All models"
                  options={unique(d.projects.map((p) => p.model)).sort()}
                  value={f.model}
                  set={(v) => {
                    setF({ ...f, model: v })
                    setFocus('')
                  }}
                />
                <button className={'secondary' + (count ? ' filled' : '')} onClick={() => filters(true)}>
                  <SlidersHorizontal size={16} />
                  Filters{count > 0 ? ' (' + count + ')' : ''}
                </button>
              </>
            )}
            {archiveMode && (
              <button
                className="secondary"
                onClick={() => {
                  setHistoric(false)
                  setF(blank)
                }}
              >
                Reviewed only
              </button>
            )}
          </div>
          <div className="explore-suggestions" aria-label="Explore major corridors">
            {['Delhi–Mumbai','Samruddhi','Atal Setu'].map(name=><button key={name} onClick={()=>{setF(blank);search(name);changeTab('Roads')}}>{name}</button>)}
          </div>
          <nav className="tab-nav" aria-label="Record type">
            {options.map((t) => (
              <button
                className={tab === t ? 'selected' : ''}
                key={t}
                aria-pressed={tab === t}
                onClick={() => {
                  changeTab(t)
                  setFocus('')
                }}
              >
                {t}
              </button>
            ))}
          </nav>
        </div>
        <div className="result-head">
          <span aria-live="polite">
            {rows.length}{' '}
            {archiveMode
              ? 'locations'
              : tab === 'Roads'
                ? rows.length === 1
                  ? 'project'
                  : 'projects'
                : tab === 'Companies'
                  ? 'organisations'
                  : 'plazas'}
          </span>
          {(count > 0 || query) && (
            <button className="text-btn" onClick={reset}>
              Reset
            </button>
          )}
          <div className="sort">
            <ArrowDownUp size={14} />
            <Select
              label="Sort results"
              all="Featured"
              value={sort}
              set={order}
              options={
                tab === 'Roads'
                  ? [
                      ['name', 'Name A–Z'],
                      ['length', 'Longest'],
                      ['end', 'Expiry'],
                    ]
                  : [['name', 'Name A–Z']]
              }
            />
          </div>
        </div>
        <div className="results" ref={scroll}>
          {tab === 'Companies' && (
            <div className="history-opt">
              <small>
                Links include historical roles and project companies held by a parent or trust. Open a profile
                for dates.
              </small>
            </div>
          )}
          {tab === 'Toll plazas' && d.archive.length > 0 && (
            <div className="history-opt">
              {archiveMode && (
                <small>Historical GIS records only. Status, rates and agency details are unverified.</small>
              )}
              {historicSwitch}
              {!!d.schedules?.length && (
                <a href="#/tolls" className="text-btn">
                  Fees and contracts
                </a>
              )}
            </div>
          )}
          {rows.slice(0, limit).map((r) => {
            const road = isRoad(r)
              ? r
              : 'projectId' in r
                ? d.projects.find((p) => p.id === r.projectId)
                : null
            const kind = isRoad(r)
              ? 'road'
              : 'projectId' in r
                ? 'plaza'
                : 'kind' in r
                  ? 'company'
                  : 'location'
            const state = isRoad(r) ? r.states.join(', ') : 'state' in r ? r.state : r.kind
            return (
              <a
                className={'result ' + kind + (focus === r.id ? ' focused' : '')}
                href={route(kind, r.id)}
                key={r.id}
                onMouseEnter={() => setHover(r.id)}
                onMouseLeave={() => setHover('')}
                onFocus={() => setHover(r.id)}
                onBlur={() => setHover('')}
              >
                <div className="result-main">
                  <div className="inline">
                    {road ? (
                      <>
                        <RoadNumber road={road} />
                        <span className="model">{road.model}</span>
                      </>
                    ) : 'kind' in r ? (
                      <span className="inline muted">
                        <Building2 size={14} /> {r.kind}
                      </span>
                    ) : (
                      <span className="inline muted">
                        <CircleParking size={15} />
                        {('highway' in r && r.highway) || 'Historical location'}
                      </span>
                    )}
                  </div>
                  <strong>{r.name}</strong>
                  {'kind' in r ? (
                    <small>
                      {d.relationships.filter((l) => l.organizationId === r.id || l.subject === r.id).length}{' '}
                      documented links
                    </small>
                  ) : (
                    <small>
                      <MapPin size={13} />
                      {state}
                      {isRoad(r) && r.lengthKm && (
                        <>
                          <i /> {r.lengthKm} km
                        </>
                      )}
                      {'projectId' in r && (
                        <>
                          <i /> {r.precision}
                        </>
                      )}
                    </small>
                  )}
                </div>
                {road && d.atlas ? (
                  <MiniMap road={road} place={'point' in r ? r.point : undefined} />
                ) : (
                  <ChevronRight size={17} />
                )}
              </a>
            )
          })}
          {rows.length > limit && (
            <button className="secondary more" onClick={() => more(limit + 40)}>
              Load more
            </button>
          )}
          {!rows.length && (
            <div className="empty">
              <MapPinOff />
              <h3>No matches</h3>
              <p>Try a wider search or remove a filter.</p>
              <button className="secondary" onClick={reset}>
                Clear search and filters
              </button>
              {query && !archiveMode && historical.length > 0 && historicSwitch}
            </div>
          )}
        </div>
        <a className="sidebar-footer" href="#/coverage">
          <Database size={15} /> <span>Coverage across {states(d.projects).length} states and UTs</span>
          <ChevronRight size={15} />
        </a>
      </aside>
      <div className="map-slot">
        <AtlasMap
          roads={archiveMode ? [] : roadView}
          plazas={archiveMode ? [] : plazas.filter((p) => roadView.some((r) => r.id === p.projectId))}
          hover={hover}
          focus={focus}
          expanded={expanded}
          expand={() => expand(!expanded)}
          archiveMode={archiveMode}
          historyRows={historical}
        />
      </div>
      <button
        className="mobile-switch primary"
        onClick={() => {
          setMap(!onMap)
          expand(false)
        }}
      >
        {onMap ? (
          <>
            <List />
            Results ({rows.length})
          </>
        ) : (
          <>
            <MapIcon />
            Map view
          </>
        )}
      </button>
      {modal && (
        <FilterPanel
          value={f}
          apply={(next) => {
            setF(next)
            setFocus('')
            filters(false)
          }}
          close={() => filters(false)}
        />
      )}
    </div>
  )
}
