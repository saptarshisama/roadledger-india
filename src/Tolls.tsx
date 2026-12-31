import { useState } from 'react'
import { ArrowLeftRight, ArrowRight, ArrowUpRight, Search } from 'lucide-react'
import type { FeeSheet, FeeMatrix, Plaza } from '../docs/CONTRACT'
import {
  type AppData,
  Back,
  Cite,
  useData,
  normalize,
  netcNumber,
  date,
  unit,
  unique,
  Select,
  route,
  NoData,
} from './common'
import { displayNumber } from './finance.mjs'
import './tolls.css'

function price(value: string | null) {
  return value === null ? 'Unavailable' : '₹' + displayNumber(value.replace(/\.00$/, ''))
}

export function MatrixLookup({ matrix, initial }: { matrix: FeeMatrix; initial?: string }) {
  const d = useData()
  const options = matrix.stops.map((s) => [s.code, s.name] as [string, string])
  const [entry, enter] = useState(
    matrix.stops.find((s) => s.plazaId && s.plazaId === initial)?.code ??
      matrix.stops.find((s) => s.plazaId)?.code ??
      options[0][0],
  )
  const [exit, leave] = useState(
    matrix.stops.find((s) => s.code !== entry && s.plazaId)?.code ?? options.find((o) => o[0] !== entry)![0],
  )
  const i = matrix.stops.findIndex((s) => s.code === entry),
    j = matrix.stops.findIndex((s) => s.code === exit)
  const [choice, choose] = useState(matrix.classes[0].vehicle)
  const selected = matrix.classes.find((c) => c.vehicle === choice)!
  const source = d.sources.find((s) => s.id === matrix.sources[0])!
  return (
    <section className="panel lookup">
      <div className="spread">
        <h2>Entry and exit fares</h2>
        <span className="fee-year">{matrix.period}</span>
      </div>
      <p>
        Hyderabad Outer Ring Road · Historical one-way fees. Choose two different interchanges. Today’s fee
        may differ.
      </p>
      <div className="pair-select">
        <label>
          Entry
          <Select
            label="Entry interchange"
            options={options}
            value={entry}
            set={(v) => {
              if (v === exit) leave(entry)
              enter(v)
            }}
          />
        </label>
        <button
          className="icon"
          aria-label="Reverse journey"
          onClick={() => {
            enter(exit)
            leave(entry)
          }}
        >
          <ArrowLeftRight size={17} />
        </button>
        <label>
          Exit
          <Select
            label="Exit interchange"
            options={options.filter(([code]) => code !== entry)}
            value={exit}
            set={leave}
          />
        </label>
      </div>
      <div className="fare-answer" aria-live="polite">
        <div>
          <strong>
            {matrix.stops[i].name} → {matrix.stops[j].name}
          </strong>
          <small>{choice}</small>
        </div>
        <b>{price(selected.amounts[i][j])}</b>
      </div>
      <div className="vehicle-prices" role="group" aria-label="Vehicle class">
        {matrix.classes.map((row) => (
          <button
            className="fee-row"
            key={row.vehicle}
            onClick={() => choose(row.vehicle)}
            aria-pressed={choice === row.vehicle}
          >
            <span>{row.vehicle}</span>
            <strong>{price(row.amounts[i][j])}</strong>
          </button>
        ))}
      </div>
      <div className="spread proof">
        <a
          className="action"
          href={source.url.split('#')[0] + '#page=' + selected.page}
          target="_blank"
          rel="noreferrer"
        >
          HMDA p. {selected.page} · row {entry}, column {exit} <ArrowUpRight size={14} />
        </a>
        <Cite ids={matrix.sources} label="How we checked" />
      </div>
      <small>
        All {options.length} interchanges in the published table are available. Each direction is read from
        its own cell. Same-stop entries are excluded.
      </small>
    </section>
  )
}

export function SheetPanel({ sheets }: { sheets: FeeSheet[] }) {
  const d = useData()
  const [id, set] = useState(sheets[0].id)
  const item = sheets.find((s) => s.id === id) ?? sheets[0]
  const archived = item.kind === 'archive'
  const name = (s: FeeSheet) =>
    s.kind === 'archive' ? 'NHAI archive · ' + date(s.from) : 'NHAI · ' + s.period
  return (
    <section className="panel historic-fee">
      <div className="spread">
        <h2>Historical fee evidence</h2>
        <Cite ids={item.sources} />
      </div>
      {sheets.length > 1 && (
        <Select
          label="Historical fee document"
          value={item.id}
          set={set}
          options={sheets.map((s) => [s.id, name(s)])}
        />
      )}
      <strong className="fee-caption">
        {item.name} · {archived ? '' : 'linked project '}
        {item.highway}
      </strong>
      <div className="inline">
        <span className="fee-year">{archived ? 'Archived copy' : 'Authority document'}</span>
        <small>
          {item.period}
          {archived ? ' · TIS ' + item.id.slice(4) : ''}
        </small>
      </div>
      <p>
        {archived
          ? 'Effective ' + date(item.from) + ' · end date unavailable'
          : item.from
            ? 'The dates describe the financial year covered. The tender does not confirm the exact days these fees applied.'
            : 'The document does not establish an effective date.'}
      </p>
      <div className="vehicle-prices">
        {item.vehicles.map((vehicle, i) => (
          <div className="fee-row" key={vehicle}>
            <span>{vehicle}</span>
            <strong>{price(item.amounts[i])}</strong>
          </div>
        ))}
      </div>
      <p className="note">
        {archived
          ? 'A third party preserved this NHAI table. We checked the transcription independently. Names, highway numbers, kilometre markers and operators can change.'
          : item.notes}{' '}
        Use this record for historical research only.
      </p>
      {archived && (
        <div className="spread">
          {item.subject && (
            <a className="action" href={route('plaza', item.subject)}>
              Linked plaza · {d.plazas.find((t) => t.id === item.subject)?.name} <ArrowRight size={14} />
            </a>
          )}
          <a className="action" href="#/tolls/archive">
            Browse the archive <ArrowRight size={14} />
          </a>
        </div>
      )}
    </section>
  )
}

export function crossEvidence(d: AppData, t: Plaza) {
  const notices = (d.schedules ?? []).filter((s) => s.subject === t.id && s.kind === 'notice')
  const archived = (d.schedules ?? []).find((s) => s.subject === t.id && s.kind === 'archive')
  const matrix = d.matrices?.find((m) => m.stops.some((s) => s.plazaId === t.id))
  const active = d.rates.some(
    (r) => r.subject === t.id && r.status === 'official' && r.from <= d.asOf && !!r.to && r.to >= d.asOf,
  )
  const right = d.relationships.find(
    (r) => r.subject === t.projectId && (r.role === 'collectionRight' || r.role === 'collector'),
  )
  const agency = d.relationships.filter((r) => r.subject === t.id && r.role === 'collectionAgency')
  return { notices, archived, matrix, active, right, agency }
}

function RegisterList() {
  const d = useData()
  const [state, setState] = useState(''),
    [query, search] = useState(''),
    [scope, filter] = useState('')
  const code = netcNumber(query)
  const list = d.plazas
    .map((t) => {
      const project = d.projects.find((p) => p.id === t.projectId)!
      const e = crossEvidence(d, t)
      const holder = d.organizations.find((o) => o.id === e.right?.organizationId)
      const agencies = unique(
        e.agency.map((a) => d.organizations.find((o) => o.id === a.organizationId)?.name || ''),
      )
      return { t, project, holder, agencies, ...e }
    })
    .filter(
      (r) =>
        (!state || r.t.state === state) &&
        (code
          ? r.t.directory?.code === code
          : !query.trim() ||
            [
              r.t.name,
              r.t.state,
              r.t.directory?.code,
              r.t.directory?.name,
              r.t.directory?.district,
              r.project.name,
              r.project.highway,
              r.holder?.name,
              ...r.agencies,
            ].some((s) => s && normalize(s).includes(normalize(query)))) &&
        (!scope ||
          (scope === 'active' && r.active) ||
          (scope === 'notice' && r.notices.length) ||
          (scope === 'distance' && r.matrix) ||
          (scope === 'agency' && r.agency.length) ||
          (scope === 'archived' && r.archived)),
    )
  return (
    <section className="panel toll-index">
      <div className="register-search">
        <label className="text-search">
          <Search size={17} />
          <input
            aria-label="Search plaza register"
            placeholder="Plaza, NETC code, road or company"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <Select
          label="Register state"
          options={unique(d.plazas.map((t) => t.state)).sort()}
          value={state}
          set={setState}
          all="All states"
        />
        <Select
          label="Evidence type"
          options={[
            ['active', 'Official schedule in date'],
            ['notice', 'Historic NHAI document'],
            ['archived', 'Archived NHAI data'],
            ['distance', 'Entry and exit fares'],
            ['agency', 'Named historic agency'],
          ]}
          all="All evidence"
          value={scope}
          set={filter}
        />
      </div>
      <div className="spread register-count">
        <strong aria-live="polite">{unit(list.length, 'plaza')}</strong>
        <button
          className="text-btn"
          onClick={() => {
            search('')
            setState('')
            filter('')
          }}
        >
          Clear filters
        </button>
      </div>
      <div className="register-row register-heading" aria-hidden="true">
        <span>Plaza and road</span>
        <span>Fee evidence</span>
        <span>Collection right or authority</span>
        <span>Historic agency</span>
      </div>
      {list.map(({ t, project, active, archived, matrix, notices, right, holder, agencies }) => (
        <div className="register-row" key={t.id}>
          <div>
            <a className="action" href={route('plaza', t.id)}>
              {t.name} <ArrowUpRight size={14} />
            </a>
            <small>
              {project.highway} · {t.state}
            </small>
            {t.directory && <small>NETC {t.directory.code}</small>}
          </div>
          <div>
            <strong>
              {active
                ? 'Official schedule in date'
                : matrix
                  ? 'Entry and exit matrix'
                  : notices.length
                    ? 'NHAI fee document'
                    : archived
                      ? 'Archived NHAI table'
                      : 'No checked schedule'}
            </strong>
            <small>
              {active
                ? 'At the review cutoff'
                : matrix
                  ? matrix.period
                  : notices.length
                    ? 'Historical · ' + unit(notices.length, 'document')
                    : archived
                      ? 'Effective ' + date(archived.from)
                      : 'Check the source'}
            </small>
          </div>
          <div>
            {holder && right ? (
              <>
                <a className="action" href={route('company', holder.id)}>
                  {holder.name}
                </a>
                <Cite
                  ids={right.sources}
                  label={right.role === 'collector' ? 'Authorisation' : 'Contract terms'}
                />
              </>
            ) : (
              'Unavailable'
            )}
          </div>
          <div>
            {agencies.length ? (
              <a className="action" href={route('plaza', t.id)}>
                {agencies.join(', ')}
              </a>
            ) : (
              <small>Not identified</small>
            )}
          </div>
        </div>
      ))}
      {!list.length && <NoData>No linked plaza matches these filters.</NoData>}
    </section>
  )
}

function ArchiveList({ id }: { id?: string }) {
  const d = useData()
  const rows = (d.schedules ?? []).filter((s) => s.kind === 'archive')
  const [query, search] = useState(''),
    [state, setState] = useState(''),
    [vehicle, select] = useState('Car/Jeep/Van'),
    [limit, show] = useState(30)
  const selected = rows.find((s) => s.id === id)
  const tis = normalize(query).match(/^tis(\d+)$/)?.[1]
  const results = rows.filter(
    (s) =>
      (!state || s.state === state) &&
      (tis
        ? s.id === 'tis-' + tis
        : [s.name, s.id, s.highway, s.state].some((v) => normalize(v).includes(normalize(query)))),
  )
  if (selected)
    return (
      <>
        <Back />
        <SheetPanel sheets={[selected]} />
      </>
    )
  if (!rows.length) return <NoData>No historical station index in this edition.</NoData>
  return (
    <section className="panel toll-index">
      <div className="spread">
        <h2>NHAI station archive</h2>
        <Cite ids={rows[0].sources} label="Archive source" />
      </div>
      <p>
        Historical single journeys preserved on 1 March 2022. Dates are the effective dates printed in the
        archive. Use the current notification to plan travel.
      </p>
      <div className="register-search">
        <label className="text-search">
          <Search size={17} />
          <input
            aria-label="Search historical fees"
            placeholder="Station, highway or TIS number"
            value={query}
            onChange={(e) => {
              search(e.target.value)
              show(30)
            }}
          />
        </label>
        <Select
          label="Archive state"
          all="All states and UTs"
          options={unique(rows.map((r) => r.state)).sort()}
          value={state}
          set={(v) => {
            setState(v)
            show(30)
          }}
        />
        <Select label="Archive vehicle" options={rows[0].vehicles} value={vehicle} set={select} />
      </div>
      <div className="spread register-count">
        <strong aria-live="polite">
          {unit(results.length, 'station')} ·{' '}
          {unit(results.filter((s) => s.amounts[s.vehicles.indexOf(vehicle)] != null).length, 'fare')}
        </strong>
        <button
          className="text-btn"
          onClick={() => {
            search('')
            setState('')
            select('Car/Jeep/Van')
            show(30)
          }}
        >
          Clear filters
        </button>
      </div>
      <div className="archive-row register-heading" aria-hidden="true">
        <span>Station</span>
        <span>Road and region</span>
        <span>Effective date</span>
        <span>Single journey</span>
      </div>
      {results.slice(0, limit).map((s) => (
        <a className="archive-row" key={s.id} href={route('tolls', s.id)}>
          <span>
            <strong>{s.name}</strong>
            <small>TIS {s.id.slice(4)}</small>
          </span>
          <span>
            {s.state}
            <small>{s.highway}</small>
          </span>
          <span>{date(s.from)}</span>
          <b>
            {price(s.amounts[s.vehicles.indexOf(vehicle)] ?? null)} <ArrowUpRight size={14} />
          </b>
        </a>
      ))}
      {limit < results.length && (
        <button className="secondary" onClick={() => show((n) => n + 30)}>
          Show more stations
        </button>
      )}
      {!results.length && <NoData>No stations match this search.</NoData>}
    </section>
  )
}

export function TollRegister({ id }: { id?: string }) {
  const d = useData(),
    matrix = d.matrices?.[0]
  const archive = id === 'archive' || id?.startsWith('tis-')
  return (
    <>
      <div className="title-block">
        <div>
          <span className="eyebrow">User fees · {date(d.asOf)}</span>
          <h1>Toll register</h1>
          <p>
            Find the fee evidence for a crossing and who held the right to collect it. A concession agreement
            alone cannot identify who staffed a booth.
          </p>
        </div>
      </div>
      <nav className="tab-nav report-tabs" aria-label="Toll register sections">
        <a href="#/tolls" className={!id ? 'selected' : ''} aria-current={!id ? 'page' : undefined}>
          Plazas and contracts
        </a>
        {matrix && (
          <a
            href="#/tolls/hyderabad"
            className={id === 'hyderabad' ? 'selected' : ''}
            aria-current={id === 'hyderabad' ? 'page' : undefined}
          >
            Hyderabad ORR
          </a>
        )}
        {!!d.schedules?.length && (
          <a
            href="#/tolls/archive"
            className={archive ? 'selected' : ''}
            aria-current={archive ? 'page' : undefined}
          >
            Fee archive
          </a>
        )}
      </nav>
      {archive ? (
        <ArchiveList id={id} />
      ) : id === 'hyderabad' && matrix ? (
        <div className="columns">
          <MatrixLookup matrix={matrix} />
          <section className="panel">
            <h2>Which road is covered?</h2>
            <p>
              The table covers the Nehru Outer Ring Road around Hyderabad. Select a mapped interchange to
              inspect its agency records and project documents.
            </p>
            {matrix.stops
              .filter((s) => s.plazaId)
              .map((s) => (
                <a className="fee-row action" key={s.code} href={route('plaza', s.plazaId)}>
                  {s.name}
                  <ArrowRight size={15} />
                </a>
              ))}
            <p className="note">
              The schedule is historical. A dated fee at one interchange does not establish a single price for
              the entire road.
            </p>
          </section>
        </div>
      ) : (
        <RegisterList />
      )}
    </>
  )
}
