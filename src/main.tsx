import { createRoot } from 'react-dom/client'
import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  BookOpen,
  ChartNoAxesCombined,
  Database,
  Map,
  Menu,
  Network,
  Tickets,
  PieChart,
  X,
  ExternalLink,
  Download,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'
import type { Catalog } from '../docs/CONTRACT'
import {
  type AppData,
  type Archive,
  type Atlas,
  type Snapshot,
  Store,
  Modal,
  SourceCard,
  route,
  date,
  Back,
  Select,
} from './common'
import { MapDefs } from './Atlas'
import Explorer from './Explorer'
const RecordPage = lazy(() => import('./Records').then((m) => ({ default: m.RecordPage })))
const FlowPage = lazy(() => import('./Flow').then((m) => ({ default: m.FlowPage })))
const Analytics = lazy(() => import('./Reference').then((m) => ({ default: m.Analytics })))
const Coverage = lazy(() => import('./Reference').then((m) => ({ default: m.Coverage })))
const Models = lazy(() => import('./Reference').then((m) => ({ default: m.Models })))
const SourceRegister = lazy(() => import('./Reference').then((m) => ({ default: m.SourceRegister })))
const TollRegister = lazy(() => import('./Tolls').then((m) => ({ default: m.TollRegister })))
class ViewBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <div role="alert">
        <h1>This view could not load</h1>
        <p>A newer version may be available or the connection was interrupted.</p>
        <button className="primary" onClick={() => location.reload()}>
          Reload app
        </button>
      </div>
    ) : (
      this.props.children
    )
  }
}
import './styles.css'
import './atlas.css'
import './reports.css'

const navigation = [
  ['explore', 'Explore', Map],
  ['money', 'Follow the money', Network],
  ['tolls', 'Toll register', Tickets],
  ['analytics', 'Analytics', ChartNoAxesCombined],
  ['coverage', 'Data coverage', PieChart],
  ['models', 'Model guide', BookOpen],
] as const
function current() {
  return (location.hash.slice(2) || 'explore').split('/')
}
async function response(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw Error('Could not load ' + url)
  return res
}
const read = async <T,>(url: string): Promise<T> => (await response(url)).json()
function App() {
  const [catalog, setCatalog] = useState<Catalog>(),
    [snapshot, setSnapshot] = useState(0),
    [error, setError] = useState(false)
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [refreshing, setRefreshing] = useState(false)
  const [refreshMessage, setRefreshMessage] = useState('')
  const [atlas, setAtlas] = useState<Atlas>(),
    [archive, setArchive] = useState<Archive[]>([])
  const [[page, id], navigate] = useState(current)
  const [docs, cite] = useState<string[]>([]),
    [menu, setMenu] = useState(false)
  const content = useRef<HTMLElement>(null)
  const [focus, target] = useState(page === 'explore' ? id : '')
  useEffect(() => {
    const requested = new URLSearchParams(location.search).get('snapshot')
    response('/api/catalog' + (requested ? '?snapshot=' + encodeURIComponent(requested) : ''))
      .then(async (r) => {
        const c: Catalog = await r.json()
        if (
          ![c.projects, c.plazas, c.organizations, c.facts, c.rates, c.relationships, c.sources].every(
            Array.isArray,
          )
        )
          throw Error('Incomplete catalogue')
        setSnapshot(Number(r.headers.get('X-Snapshot-Id')))
        setCatalog(c)
      })
      .catch(() => setError(true))
    read<Snapshot[]>('/api/snapshots')
      .then(setSnapshots)
      .catch(() => setSnapshots([]))
    read<Atlas>('/atlas.json')
      .then(setAtlas)
      .catch(() => setAtlas(undefined))
    read<Archive[]>('/locations.json')
      .then(setArchive)
      .catch(() => setArchive([]))
    function change() {
      const next = current()
      if (!history.state) history.replaceState({ internal: true }, '')
      setMenu(false)
      cite([])
      navigate(next)
      if (next[0] === 'explore') target(next[1] || '')
      requestAnimationFrame(() => {
        content.current?.scrollTo(0, 0)
        content.current?.focus({ preventScroll: true })
      })
    }
    function esc(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenu(false)
    }
    window.addEventListener('hashchange', change)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('hashchange', change)
      window.removeEventListener('keydown', esc)
    }
  }, [])
  useEffect(() => {
    document.title =
      (navigation.find((n) => n[0] === page)?.[1] ||
        [...(catalog?.projects ?? []), ...(catalog?.plazas ?? []), ...(catalog?.organizations ?? [])].find(
          (o) => o.id === id,
        )?.name ||
        'India road atlas') + ' · RoadLedger'
  }, [page, id, catalog])
  async function refresh() {
    if (refreshing) return
    setRefreshing(true)
    setRefreshMessage('')
    try {
      const latest = await read<Snapshot[]>('/api/snapshots')
      const newest = latest[0]
      if (!newest) throw Error('No edition')
      const sameEdition = snapshots.find((s) => s.id === snapshot)?.sha256 === newest.sha256
      if (!sameEdition || snapshot !== newest.id) {
        const next = await read<Catalog>('/api/catalog?snapshot=' + newest.id)
        if (
          ![
            next.projects,
            next.plazas,
            next.sources,
            next.facts,
            next.rates,
            next.relationships,
            next.organizations,
          ].every(Array.isArray)
        )
          throw Error('Incomplete edition')
        setCatalog(next)
        setSnapshot(newest.id)
        const url = new URL(location.href)
        url.searchParams.delete('snapshot')
        history.replaceState(history.state, '', url.href)
      }
      setSnapshots(latest)
      setRefreshMessage(
        sameEdition
          ? 'You have the latest published data. Checked ' +
              new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
              '.'
          : 'Loaded the latest published data, reviewed ' + date(newest.asOf) + '.',
      )
    } catch {
      setRefreshMessage('Could not check for updates. Your current data is still available. Try again.')
    } finally {
      setRefreshing(false)
    }
  }
  if (!catalog)
    return (
      <div className="loading" role="status">
        <img src="/road.svg" alt="" />
        <h1>RoadLedger</h1>
        {error ? (
          <>
            <p>The catalogue is unavailable. Check the local service and the selected snapshot.</p>
            <button className="primary" onClick={() => location.reload()}>
              Retry
            </button>
            <a href="/">Open latest edition</a>
          </>
        ) : (
          <p>Opening the road atlas…</p>
        )}
      </div>
    )
  const data: AppData = {
    ...catalog,
    snapshot,
    snapshots,
    atlas,
    archive,
    cite,
    mapTo: (id) => {
      location.hash = '/explore/' + id
    },
  }
  let report
  switch (page) {
    case 'explore':
      break
    case 'money':
      report = <FlowPage key={id} id={id} />
      break
    case 'analytics':
      report = <Analytics />
      break
    case 'tolls':
      report = <TollRegister id={id} />
      break
    case 'coverage':
      report = <Coverage />
      break
    case 'models':
      report = <Models />
      break
    case 'sources':
      report = <SourceRegister />
      break
    case 'road':
    case 'plaza':
    case 'company':
    case 'location':
      report = <RecordPage key={page + id} kind={page} id={id} />
      break
    default:
      report = (
        <>
          <Back />
          <h1>Page not found</h1>
          <a href="#/explore">Open the explorer</a>
        </>
      )
  }
  const edition = snapshot ? '?snapshot=' + snapshot : ''
  return (
    <Store.Provider value={data}>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault()
          content.current?.focus()
        }}
      >
        Skip to content
      </a>
      <header>
        <a href="#/explore" className="brand" onClick={() => setMenu(false)}>
          <img src="/road.svg" alt="" />
          RoadLedger
        </a>
        <nav className={menu ? 'open' : ''} aria-label="Primary">
          {navigation.map(([key, label, Icon]) => (
            <a
              href={route(key)}
              key={key}
              onClick={() => setMenu(false)}
              aria-current={
                key === page || (key === 'explore' && ['road', 'company', 'plaza', 'location'].includes(page))
                  ? 'page'
                  : undefined
              }
            >
              <Icon />
              {label}
            </a>
          ))}
        </nav>
        <div className="header-end">
          <button
            className="icon refresh-data"
            aria-label="Refresh published data"
            title="Refresh published data"
            disabled={refreshing}
            onClick={refresh}
          >
            <RefreshCw size={17} className={refreshing ? 'spin' : ''} />
          </button>
          <a
            className="sources-link"
            aria-label="Sources"
            aria-current={page === 'sources' ? 'page' : undefined}
            href="#/sources"
          >
            <Database size={16} />
            Sources
          </a>
          <button
            aria-label="Download data"
            title="Download data"
            className="icon download"
            onClick={() => cite(['download'])}
          >
            <Download size={18} />
          </button>
          <button
            className="icon burger"
            aria-label="Navigation"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {refreshMessage && (
        <div className="refresh-notice" role="status">
          <span>{refreshMessage} Source links can be checked in Sources.</span>
          <button className="icon" aria-label="Dismiss refresh message" onClick={() => setRefreshMessage('')}>
            <X size={15} />
          </button>
        </div>
      )}
      <MapDefs />
      <main id="main" tabIndex={-1} ref={content} className={page === 'explore' ? 'exploring' : 'reporting'}>
        <div className="explore-wrap" hidden={page !== 'explore'}>
          <Explorer target={focus} />
        </div>
        {report && (
          <div className="report">
            <ViewBoundary key={page}>
              <Suspense
                fallback={
                  <p role="status" className="section-loading">
                    Opening this view…
                  </p>
                }
              >
                {report}
              </Suspense>
            </ViewBoundary>
            <footer>
              RoadLedger · Snapshot {date(data.asOf)} · Selected disclosures only
              <a href="#/sources">Sources and methods</a>
            </footer>
          </div>
        )}
      </main>
      {docs.length > 0 && (
        <Modal
          title={
            docs[0] === 'about'
              ? 'Using the explorer'
              : docs[0] === 'download'
                ? 'Download data'
                : 'Source evidence'
          }
          onClose={() => cite([])}
        >
          {docs[0] === 'about' ? (
            <>
              <p>
                Select a road, plaza or company to inspect its evidence. Choose <b>Follow the money</b> for
                construction finance, toll rights and a taxpayer view.
              </p>
              <p>
                Roads in the list have individual records. The wider highway network provides geographic
                context. Map paths are approximate. For keyboard navigation use the results list, press / to
                search or focus the map and use the arrow keys, +, − and Home.
              </p>
              <p>Records reflect different dates. Unavailable amounts are left blank or marked as missing.</p>
              <a className="text-btn" href="#/coverage">
                View coverage <ArrowRight />
              </a>
            </>
          ) : docs[0] === 'download' ? (
            <>
              <p>
                Download the full reviewed catalogue dated {date(data.asOf)}, including source references,
                project relationships and disclosures in nominal ₹ crore. Single-trip rates are in rupees. Map
                reference layers are separate.
              </p>
              <a
                className="primary"
                href={'/api/catalog' + edition}
                download={'roadledger-' + data.asOf + '.json'}
              >
                <Download />
                Download JSON
              </a>
              <p>
                <a href="/api/snapshots" target="_blank" rel="noopener noreferrer">
                  View snapshot history <ExternalLink size={14} />
                </a>
              </p>
              {snapshots.length > 1 && (
                <label>
                  Browse edition
                  <Select
                    value={String(snapshot)}
                    label="Browse edition"
                    set={(v) => {
                      location.href = '?snapshot=' + v + '#/explore'
                    }}
                    options={snapshots.map((v) => [String(v.id), date(v.asOf) + ' · #' + v.id])}
                  />
                </label>
              )}
            </>
          ) : (
            data.sources.filter((s) => docs.includes(s.id)).map((s) => <SourceCard key={s.id} source={s} />)
          )}
        </Modal>
      )}
    </Store.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
