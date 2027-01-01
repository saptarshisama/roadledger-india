import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowUpRight, BookOpenText, ChevronRight, FileText, X, RefreshCw } from 'lucide-react'
import type { Catalog, Metric, Status, Source, Fact, Relationship, Project } from '../docs/CONTRACT'
import { displayNumber } from './finance.mjs'

export type Point = [number, number]
export type Atlas = {
  india: string
  land: string
  rivers: string
  primary: string
  secondary: string
  state: string
  express: string
  construction: string
  counts: Record<string, number>
}
export type Archive = {
  id: string
  name: string
  point: Point
  state: string
  district?: string
  highway?: string
  section?: string
  updated?: string
}
export type Snapshot = { id: number; asOf: string; importedAt: string; sha256: string }
export type AppData = Catalog & {
  atlas?: Atlas
  archive: Archive[]
  snapshots: Snapshot[]
  snapshot: number
  cite: (ids: string[]) => void
  mapTo: (id: string) => void
}
export const Store = createContext<AppData>(null!)
export const useData = () => useContext(Store)
export const statusText: Record<Status, string> = {
  official: 'Officially reported',
  audited: 'Audited',
  contract: 'Contract terms',
  corroborated: 'Corroborated',
  derived: 'Derived',
  estimated: 'Estimated',
  unverified: 'Unverified',
  disputed: 'Disputed',
  company: 'Company reported',
  archived: 'Archived agency record',
}
export const labels: Record<Metric, string> = {
  projectCost: 'Project cost',
  approvedCost: 'Approved cost',
  awardCost: 'Awarded contract cost',
  revisedCost: 'Revised cost',
  actualExpenditure: 'Actual expenditure',
  constructionCost: 'Construction cost',
  landCost: 'Land acquisition',
  publicContribution: 'Public contribution',
  privateContribution: 'Private contribution',
  grant: 'Government grant',
  debt: 'Debt',
  equity: 'Equity',
  grossToll: 'Gross toll collections',
  annuity: 'Annuity',
  maintenance: 'Maintenance',
  premium: 'Premium',
  revenueShare: 'Revenue share',
  tollRevenue: 'Toll revenue',
  concessionFee: 'Concession fee',
  contractRemittance: 'Contractual remittance',
}
export const roleText: Record<Relationship['role'], string> = {
  authority: 'Authority',
  owner: 'Legal owner',
  operator: 'Operator',
  collector: 'Collection authority',
  collectionRight: 'Contractual right to collect',
  collectionAgency: 'Fee collection agency',
  tollSystems: 'Toll system operator',
  boothVendor: 'On-site collection contractor',
  concessionaire: 'Concessionaire',
  contractor: 'Contractor',
  maintenance: 'Maintenance contractor',
  parent: 'Parent',
  lender: 'Lender',
  beneficiary: 'Toll beneficiary',
  investor: 'Investor',
  trust: 'Trust',
}
export const money = (amount: string) => '₹' + displayNumber(amount) + ' cr'
export const date = (s?: string) =>
  s
    ? new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'Not documented'
export const unique = (v: string[]) => [...new Set(v)]
export const states = (projects: Project[]) => unique(projects.flatMap((p) => p.states)).sort()
export const unit = (n: number, s: string, plural?: string) => n + ' ' + (n === 1 ? s : (plural ?? s + 's'))
export const normalize = (s: string) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]/gu, '')
export const missing = 'Not established by the selected sources'
export const collectionTerms = (terms?: string) =>
  terms?.replace(
    /^The (?:company|SPV) collects tolls\./,
    'The concession company holds the right to collect tolls.',
  )
export const netcNumber = (query: string) => normalize(query).match(/^(?:netc)?(\d{5,6})$/)?.[1]
export const route = (kind: string, id?: string) => '#/' + kind + (id ? '/' + id : '')
export function back() {
  if (history.state?.internal) history.back()
  else location.hash = '/explore'
}
export function Back() {
  return (
    <button onClick={back} className="text-btn">
      <ArrowLeft size={16} />
      Back
    </button>
  )
}
export function Badge({ status }: { status: Status }) {
  return <span className={'badge ' + status}>{statusText[status]}</span>
}
export function RoadNumber({ road }: { road: Project }) {
  return <span className="highway">{road.highway}</span>
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    const trigger = document.activeElement
    el.showModal()
    return () => {
      el.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? 'wide' : ''}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal-content">
        <div className="modal-heading">
          <h2>{title}</h2>
          <button aria-label="Close" className="icon" onClick={onClose}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Cite({ ids, label }: { ids: string[]; label?: string }) {
  const { cite } = useData()
  if (!ids.length) return null
  return (
    <button className="text-btn cite" onClick={() => cite(unique(ids))}>
      <FileText size={14} />
      {label || (ids.length === 1 ? 'Source' : unit(unique(ids).length, 'source'))}
    </button>
  )
}
export function SourceCard({ source: s }: { source: Source }) {
  const { snapshot } = useData()
  const [checking, setChecking] = useState(false)
  const [health, setHealth] = useState<{
    status: string
    checkedAt: string
    httpStatus?: number
    reason?: string
  }>()
  const [failed, setFailed] = useState(false)
  const checkVersion = useRef(0)
  useEffect(() => {
    checkVersion.current++
    setHealth(undefined)
    setFailed(false)
    setChecking(false)
    return () => {
      checkVersion.current++
    }
  }, [s.id, s.url, snapshot])
  async function check() {
    const version = ++checkVersion.current
    setChecking(true)
    setFailed(false)
    try {
      const r = await fetch(
        '/api/source-health?source=' + encodeURIComponent(s.id) + '&snapshot=' + snapshot,
        { signal: AbortSignal.timeout(10000) },
      )
      if (!r.ok) throw Error('Check failed')
      const result = await r.json()
      if (version === checkVersion.current) setHealth(result)
    } catch {
      if (version === checkVersion.current) setFailed(true)
    } finally {
      if (version === checkVersion.current) setChecking(false)
    }
  }
  return (
    <article className="doc">
      <div className="spread">
        <Badge status={s.status} />
        <span className="tiny">{s.publisher}</span>
      </div>
      <h3>
        <a href={s.url} rel="noopener noreferrer" target="_blank">
          {s.title} <ArrowUpRight size={16} />
        </a>
      </h3>
      <dl>
        {[
          ['Location', s.locator],
          ['Period', s.period],
          ['Published', date(s.published)],
          ['Retrieved', date(s.retrieved)],
          ['Extraction', s.method],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {s.notes && <p>{s.notes}</p>}
      <a className="text-btn" href={s.url} target="_blank" rel="noopener noreferrer">
        Open original document <ArrowUpRight size={15} />
      </a>
      <div className="source-health">
        <button className="secondary" disabled={checking} onClick={check}>
          <RefreshCw size={14} className={checking ? 'spin' : ''} />
          {checking ? 'Checking link…' : 'Check live source'}
        </button>
        <span role="status">
          {failed
            ? 'Check unavailable. You can still open the original link.'
            : health
              ? (health.status === 'reachable'
                  ? 'Publisher link responded'
                  : health.status === 'unavailable'
                    ? 'Publisher link is unavailable'
                    : 'Automatic check was inconclusive') +
                (health.httpStatus ? ' · HTTP ' + health.httpStatus : '') +
                ' · ' +
                new Date(health.checkedAt).toLocaleString()
              : 'Check whether the publisher still serves this link.'}
        </span>
        {health && (
          <small>
            A link check confirms availability only. New or revised figures require review before publication.
          </small>
        )}
      </div>
    </article>
  )
}
export function SourceList({ ids, title = 'Supporting documents' }: { ids: string[]; title?: string }) {
  const { sources, cite } = useData()
  return (
    <section className="panel">
      <h2>{title}</h2>
      {sources
        .filter((s) => ids.includes(s.id))
        .map((s) => (
          <button key={s.id} className="row-link" onClick={() => cite([s.id])}>
            <BookOpenText />
            <span>
              <strong>{s.title}</strong>
              <small>
                {s.publisher} · {s.locator}
              </small>
            </span>
            <ChevronRight />
          </button>
        ))}
    </section>
  )
}
export function FactRow({ fact: f }: { fact: Fact }) {
  return (
    <article className={'fact ' + f.status}>
      <div className="spread">
        <strong>{labels[f.metric]}</strong>
        <b>{money(f.amount)}</b>
      </div>
      <div className="inline">
        <Badge status={f.status} />
        <small>{f.period}</small>
        <Cite ids={f.sources} />
      </div>
      <p>
        {f.basis}
        {f.notes ? (/[.!?]$/.test(f.basis) ? ' ' : '. ') + f.notes : ''}
      </p>
    </article>
  )
}
export function LinkRow({
  link,
  title,
  detail,
  icon,
}: {
  link: string
  title: string
  detail?: string
  icon?: ReactNode
}) {
  return (
    <a className="row-link" href={link}>
      {icon}
      <span>
        <strong>{title}</strong>
        {detail && <small>{detail}</small>}
      </span>
      <ChevronRight />
    </a>
  )
}
export function NoData({ children }: { children?: ReactNode }) {
  return <p className="no-data">{children || missing}</p>
}
export function DataRows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="data-rows">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v ?? <span className="faint">Not documented</span>}</dd>
        </div>
      ))}
    </dl>
  )
}
export function Select({
  label,
  value,
  set,
  options,
  all,
  className,
}: {
  label: string
  value: string
  set: (v: string) => void
  options: (string | [string, string])[]
  all?: string
  className?: string
}) {
  return (
    <select aria-label={label} className={className} value={value} onChange={(e) => set(e.target.value)}>
      {all && <option value="">{all}</option>}
      {options.map((o) =>
        typeof o === 'string' ? (
          <option key={o}>{o}</option>
        ) : (
          <option key={o[0]} value={o[0]}>
            {o[1]}
          </option>
        ),
      )}
    </select>
  )
}
