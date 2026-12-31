import { useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  MapPin,
  Network,
  Building2,
  Milestone,
  Landmark,
  IndianRupee,
} from 'lucide-react'
import type { Project, Plaza, Organization, Relationship, Fact, Rate, Evidence } from '../docs/CONTRACT'
import {
  type Archive,
  useData,
  collectionTerms,
  roleText,
  labels,
  route,
  unique,
  date,
  Back,
  FactRow,
  money,
  Badge,
  Cite,
  RoadNumber,
  DataRows,
  SourceList,
  LinkRow,
  NoData,
  Select,
  unit,
} from './common'
import { firstCost, tripCost, costPerKm, eligible } from './finance.mjs'
import { MiniMap } from './Atlas'
import { MatrixLookup, SheetPanel } from './Tolls'

function evidence(records: Evidence[]) {
  return unique(records.flatMap((r) => r.sources))
}
export function Bars({ facts }: { facts: Fact[] }) {
  const maximum = Math.max(...facts.map((f) => Number(f.amount)))
  return (
    <div className="bars">
      {facts.map((f, i) => (
        <div key={i} className="bar">
          <span>{f.period}</span>
          <div className="track">
            <i style={{ width: (maximum > 0 ? (100 * Number(f.amount)) / maximum : 0) + '%' }} />
          </div>
          <b>{money(f.amount)}</b>
        </div>
      ))}
    </div>
  )
}
function Observations({ facts }: { facts: Fact[] }) {
  const yearly = facts
    .filter((f) => f.metric === 'grossToll' && eligible(f.status) && /^FY \d{4}-\d{2}$/.test(f.period))
    .sort((a, b) => a.period.localeCompare(b.period))
  const other = facts.filter((f) => !yearly.includes(f))
  if (!facts.length) return <NoData>No toll receipts found for this scope in the selected sources.</NoData>
  return (
    <>
      {yearly.length > 0 && (
        <>
          <Bars facts={yearly} />
          <small>Annual gross fees · nominal ₹ crore · {yearly.length} observations</small>
          <details>
            <summary>Annual evidence</summary>
            {yearly.map((f, i) => (
              <FactRow key={i} fact={f} />
            ))}
          </details>
        </>
      )}
      {other.map((f, i) => (
        <FactRow key={i} fact={f} />
      ))}
      <p className="note">
        Tolls collected can fund taxes, debt, operations and maintenance. Gross collections alone cannot
        establish profit. Project, plaza and monthly figures can overlap.
      </p>
    </>
  )
}
function RelationshipRow({ r, inverse = false }: { r: Relationship; inverse?: boolean }) {
  const d = useData()
  const id = inverse ? r.subject : r.organizationId
  const o = d.organizations.find((o) => o.id === id),
    p = d.projects.find((o) => o.id === id),
    t = d.plazas.find((o) => o.id === id)
  const dates = [r.from && 'From ' + date(r.from), r.to && 'Until ' + date(r.to), r.period]
    .filter(Boolean)
    .join(' · ')
  return (
    <div className="relationship">
      <div className="spread">
        <small>
          {inverse ? (r.role === 'parent' ? 'Subsidiary' : roleText[r.role] + ' for') : roleText[r.role]}
        </small>
        <Cite ids={r.sources} />
      </div>
      <a className="action" href={route(o ? 'company' : p ? 'road' : 'plaza', id)}>
        {o?.name || p?.name || t?.name} <ArrowRight size={15} />
      </a>
      {dates && <small>{dates}</small>}
      {r.notes && <p>{r.notes}</p>}
    </div>
  )
}
function Relationships({ rows, reverse = false }: { rows: Relationship[]; reverse?: boolean }) {
  if (!rows.length) return <NoData />
  return (
    <>
      {rows.map((r, i) => (
        <RelationshipRow key={i} r={r} inverse={reverse} />
      ))}
    </>
  )
}
function Overview({ p, place }: { p: Project; place?: Plaza }) {
  const { mapTo, atlas } = useData()
  return (
    <div className="panel overview">
      <div className="spread">
        <h2>{place ? 'Plaza location' : 'Route'}</h2>
        <button className="text-btn" onClick={() => mapTo(place?.id || p.id)}>
          <MapPin size={15} />
          See on map
        </button>
      </div>
      {atlas && <MiniMap road={p} place={place?.point} big />}
      <small>
        {place ? place.location : p.start + ' → ' + p.end} · {place?.precision || p.precision}{' '}
        {place ? 'position' : 'route'}
      </small>
      <DataRows
        rows={[
          ['Highway', p.highway],
          ['Category', p.category],
          ['States', p.states.join(', ')],
          ['Road length', p.lengthKm && p.lengthKm + ' km'],
          ['Status in record', p.status],
          [
            'Financing model',
            <a className="action" href="#/models">
              {p.model} →
            </a>,
          ],
        ]}
      />
      <Cite ids={unique([...(place?.sources ?? []), ...p.sources])} />
    </div>
  )
}
function Timeline({ p }: { p: Project }) {
  return (
    <section className="panel">
      <div className="spread">
        <h2>Contract and timeline</h2>
        <Cite ids={p.sources} />
      </div>
      <DataRows
        rows={[
          ['Construction start', p.started && date(p.started)],
          ['Opening', p.opened && date(p.opened)],
          ['Concession start', p.concessionStart && date(p.concessionStart)],
          ['Duration', p.duration],
          ['Scheduled end', p.concessionEnd && date(p.concessionEnd)],
        ]}
      />
      {p.notes && <p className="note">{p.notes}</p>}
      <h3>Maintenance and obligations</h3>
      <p>{p.obligations || 'Terms are missing from this record.'}</p>
      <h3>Revenue sharing</h3>
      <p>{collectionTerms(p.revenueShare) || 'No distribution terms documented here.'}</p>
    </section>
  )
}
function Title({ p, plaza }: { p: Project; plaza?: Plaza }) {
  return (
    <>
      <Back />
      <div className="title-block">
        <div>
          <div className="inline">
            <RoadNumber road={p} />
            <span className="eyebrow">
              {plaza ? 'Toll plaza' : 'Road project'} · {plaza?.state || p.states.join(', ')}
            </span>
          </div>
          <h1>{plaza?.name || p.name}</h1>
          <p>{plaza?.location || p.scope}</p>
        </div>
        <a className="primary" href={route('money', p.id)}>
          <Network />
          Follow the money <ArrowRight />
        </a>
      </div>
    </>
  )
}
function Road({ p }: { p: Project }) {
  const d = useData()
  const rows = d.relationships.filter((r) => r.subject === p.id)
  const facts = d.facts.filter((f) => f.subject === p.id)
  const tolls = facts.filter((f) => ['grossToll', 'tollRevenue'].includes(f.metric))
  const costs = facts.filter((f) => !tolls.includes(f) && f.metric !== 'contractRemittance')
  const obligations = facts.filter((f) => f.metric === 'contractRemittance')
  const byKm: Fact | undefined = firstCost(facts, p.id)
  const ratio = costPerKm(byKm?.amount, p.lengthKm)
  const sites = d.plazas.filter((t) => t.projectId === p.id)
  const gaps = [
    'actualExpenditure',
    'landCost',
    'constructionCost',
    'debt',
    'equity',
    'publicContribution',
  ].filter((metric) => !facts.some((f) => f.metric === metric))
  const roles = ['owner', 'operator', 'contractor', 'concessionaire', 'maintenance'].filter(
    (role) => !rows.some((r) => r.role === role),
  )
  return (
    <>
      <Title p={p} />
      <div className="columns">
        <div className="stack">
          <section className="panel">
            <div className="spread">
              <h2>Cost and financing</h2>
              <a className="text-btn" href={route('money', p.id)}>
                Explore flows <ArrowRight size={15} />
              </a>
            </div>
            {costs.length === 0 && (
              <NoData>Cost and funding amounts are unavailable in the project evidence.</NoData>
            )}
            {costs.map((f, i) => (
              <FactRow key={i} fact={f} />
            ))}
            {ratio && byKm && (
              <div className="note">
                <strong>
                  {labels[byKm.metric]} per km · {money(ratio)}
                </strong>
                <p>
                  Derived from {money(byKm.amount)} ÷ {p.lengthKm} km. Basis follows the disclosed figure
                  below.
                </p>
                <small>
                  {byKm.basis} · {byKm.period}
                </small>{' '}
                <Cite ids={unique([...byKm.sources, ...p.sources])} />
              </div>
            )}
            {gaps.length > 0 && (
              <p className="no-data">
                Missing fields include {gaps.map((k) => labels[k as Fact['metric']].toLowerCase()).join(', ')}
                .
              </p>
            )}
          </section>
          <section className="panel">
            <h2>Project toll receipts</h2>
            <Observations facts={tolls} />
          </section>
          {obligations.length > 0 && (
            <section className="panel">
              <h2>Historical collection agreements</h2>
              {obligations.map((f, i) => (
                <FactRow key={i} fact={f} />
              ))}
            </section>
          )}
          <section className="panel">
            <h2>Who is responsible?</h2>
            <Relationships rows={rows} />
            {roles.length > 0 && (
              <p className="no-data">
                Missing project roles include{' '}
                {roles.map((k) => roleText[k as Relationship['role']].toLowerCase()).join(', ')}. Individual
                plazas may have separate contracts.
              </p>
            )}
          </section>
        </div>
        <div className="stack">
          <Overview p={p} />
          <section className="panel">
            <h2>Associated toll plazas</h2>
            {sites.map((t) => (
              <LinkRow
                key={t.id}
                icon={<IndianRupee />}
                title={t.name}
                link={route('plaza', t.id)}
                detail={t.location}
              />
            ))}
            {sites.length === 0 && <NoData>No plaza has been linked in this edition.</NoData>}
          </section>
          <Timeline p={p} />
        </div>
      </div>
      <SourceList ids={evidence([p, ...rows, ...facts])} />
    </>
  )
}
function Tariffs({ rates }: { rates: Rate[] }) {
  const periods = unique(rates.map((r) => r.from))
    .sort()
    .reverse()
  const [period, change] = useState(periods[0])
  const rows = rates.filter((r) => r.from === period)
  const reported = rows.filter((r) => eligible(r.status))
  const [vehicle, choose] = useState(''),
    [trips, count] = useState('2')
  const rate = reported.find((r) => r.vehicle === vehicle) ?? reported[0]
  const total = tripCost(rate?.amount, Number(trips))
  if (!rates.length)
    return (
      <section className="panel">
        <h2>Vehicle tariffs</h2>
        <NoData>
          No dated single-trip tariffs in the selected evidence. Consult the current fee notification before
          travelling.
        </NoData>
      </section>
    )
  return (
    <section className="panel">
      <div className="spread">
        <h2>Single-trip tariffs</h2>
        <Select
          label="Tariff period"
          value={period}
          set={(v) => {
            change(v)
            choose('')
          }}
          options={periods.map((v) => [v, 'From ' + date(v)])}
        />
      </div>
      <p>Nominal rupees for the selected period. Verify the notified price before travelling.</p>
      <div className="tariffs">
        {rows.map((r, i) => (
          <div key={i}>
            <div className="spread">
              <strong>{r.vehicle}</strong>
              <b>₹{r.amount}</b>
            </div>
            <div className="inline">
              <Badge status={r.status} />
              <small>
                {date(r.from)} – {r.to ? date(r.to) : 'end unknown'}
              </small>
              <Cite ids={r.sources} />
            </div>
          </div>
        ))}
      </div>
      {unique(rows.map((r) => r.notes || '').filter(Boolean)).map((t) => (
        <p key={t}>{t}</p>
      ))}
      {rate && (
        <div className="note">
          <h3>Illustrative trip cost</h3>
          <div className="scenario">
            <label>
              Vehicle
              <Select
                label="Vehicle"
                value={rate.vehicle}
                set={choose}
                options={unique(reported.map((r) => r.vehicle))}
              />
            </label>
            <label>
              One-way trips
              <input type="number" min="1" max="100" value={trips} onChange={(e) => count(e.target.value)} />
            </label>
          </div>
          <strong aria-live="polite">
            {total ? '₹' + rate.amount + ' × ' + Number(trips) + ' = ₹' + total : 'Enter 1–100 whole trips'}
          </strong>
          <p>
            Uses the price for the selected period. Excludes passes, exemptions, discounts and surcharges.
          </p>
          <Cite ids={rate.sources} />
        </div>
      )}
    </section>
  )
}
function Toll({ t }: { t: Plaza }) {
  const d = useData(),
    p = d.projects.find((o) => o.id === t.projectId)!
  const roles = d.relationships.filter((r) => r.subject === t.id)
  const inherited = d.relationships.filter(
    (r) => r.subject === p.id && ['authority', 'beneficiary', 'concessionaire', 'collector'].includes(r.role),
  )
  const facts = d.facts.filter((f) => f.subject === t.id),
    rates = d.rates.filter((r) => r.subject === t.id)
  const contracts = d.relationships.filter(
    (r) => r.subject === p.id && ['collectionRight', 'tollSystems'].includes(r.role),
  )
  const matrix = d.matrices?.find((m) => m.stops.some((s) => s.plazaId === t.id))
  const sheets = (d.schedules ?? [])
    .filter((s) => s.subject === t.id)
    .sort((a, b) =>
      a.kind !== b.kind ? (a.kind === 'notice' ? -1 : 1) : (b.from ?? '').localeCompare(a.from ?? ''),
    )
  const agency = roles.filter((r) => r.role === 'collectionAgency')
  const other = roles.filter((r) => r.role !== 'collectionAgency')
  const terms = facts.filter((f) => f.metric === 'contractRemittance')
  const ids = evidence([
    t,
    ...roles,
    ...inherited,
    ...contracts,
    ...facts,
    ...rates,
    ...sheets,
    ...(matrix ? [matrix] : []),
  ])
  const checked = d.sources
    .filter((s) => ids.includes(s.id))
    .map((s) => s.retrieved)
    .sort()
    .at(-1)
  return (
    <>
      <Title p={p} plaza={t} />
      <div className="columns">
        <div className="stack">
          {matrix && <MatrixLookup matrix={matrix} initial={t.id} />}
          {sheets.length > 0 && <SheetPanel sheets={sheets} />}
          <section className="panel">
            <h2>Plaza record</h2>
            <LinkRow icon={<Milestone />} link={route('road', p.id)} title={p.name} detail="Linked project" />
            <DataRows
              rows={[
                ['Traffic', t.traffic],
                ['Latest source check', date(checked)],
                ['Position', t.point[1] + '° N, ' + t.point[0] + '° E · ' + t.precision],
                ['Revenue terms', collectionTerms(t.revenueShare || p.revenueShare)],
              ]}
            />
            {t.notes && <p>{t.notes}</p>}
            {t.directory && (
              <>
                <div className="spread">
                  <h3>NETC {t.directory.code}</h3>
                  <Cite ids={[t.directory.source]} label="IHMCL directory" />
                </div>
                <p>
                  {t.directory.name} · {t.directory.district} · NH {t.directory.highway}
                </p>
                <small>{t.directory.locator}</small>
                {t.directory.notes && <p>{t.directory.notes}</p>}
              </>
            )}
            <Cite ids={unique([...t.sources, ...p.sources])} />
          </section>
          {!matrix && <Tariffs rates={rates} />}
          <section className="panel">
            <h2>Plaza collections</h2>
            <Observations facts={facts.filter((f) => f.metric !== 'contractRemittance')} />
          </section>
          {terms.length > 0 && (
            <section className="panel">
              <h2>Agreed remittances to NHAI</h2>
              <p>
                These historical amounts were due under separate contracts. The cited documents do not confirm
                payment or gross toll collections.
              </p>
              {terms.map((f, i) => (
                <FactRow key={i} fact={f} />
              ))}
            </section>
          )}
        </div>
        <div className="stack">
          {contracts.length > 0 && (
            <section className="panel">
              <div className="spread">
                <h2>Collection contract</h2>
                <a className="text-btn" href="#/tolls">
                  Register <ArrowRight size={15} />
                </a>
              </div>
              <Relationships rows={contracts} />
              {agency.length > 0 && (
                <>
                  <h3>Historical agency appointments</h3>
                  <Relationships rows={agency} />
                </>
              )}
              {!roles.some((r) => r.role === 'boothVendor') && (
                <p className="note">
                  The current contractor staffing this booth has not been verified. A contractual right or
                  systems role alone cannot identify that firm.
                </p>
              )}
            </section>
          )}
          <Overview p={p} place={t} />
          <section className="panel">
            <h2>Plaza responsibilities</h2>
            {other.length > 0 && <Relationships rows={other} />}
            {!contracts.length && agency.length > 0 && <Relationships rows={agency} />}
            {!contracts.length && !roles.some((r) => r.role === 'collector') && (
              <p className="no-data">No separate toll collector is identified here.</p>
            )}
            <h3>Project-level roles</h3>
            <Relationships rows={inherited} />
          </section>
          <Timeline p={p} />
        </div>
      </div>
      <SourceList ids={ids} title="Plaza evidence" />
    </>
  )
}
function Company({ company: o }: { company: Organization }) {
  const d = useData()
  const direct = d.relationships.filter((r) => r.subject === o.id)
  const reverse = d.relationships.filter((r) => r.organizationId === o.id)
  const orgIds = d.organizations.map((c) => c.id)
  const children = reverse.filter((r) => orgIds.includes(r.subject))
  const projectLinks = reverse.filter((r) => !orgIds.includes(r.subject))
  const related = d.relationships.filter((r) =>
    children.some((c) => c.subject === r.organizationId && ['parent', 'trust'].includes(c.role)),
  )
  const roads = d.projects.filter((p) => [...projectLinks, ...related].some((r) => r.subject === p.id))
  const sites = d.plazas.filter(
    (t) => projectLinks.some((r) => r.subject === t.id) || roads.some((p) => p.id === t.projectId),
  )
  const facts = d.facts.filter((f) => f.subject === o.id)
  const footprint = unique([...roads.flatMap((p) => p.states), ...sites.map((t) => t.state)]).sort()
  return (
    <>
      <Back />
      <div className="title-block">
        <div>
          <span className="eyebrow">{o.kind}</span>
          <h1>{o.name}</h1>
          <p>{o.notes}</p>
        </div>
        <Cite ids={o.sources} />
      </div>
      <div className="columns">
        <div className="stack">
          <section className="panel">
            <h2>Corporate relationships</h2>
            {direct.length > 0 && <Relationships rows={direct} />}
            {(direct.length > 0 || children.length > 0) && (
              <div className="org-node">
                <ArrowDown />
                {o.name}
                {children.length > 0 && <ArrowDown />}
              </div>
            )}
            {children.length > 0 && <Relationships rows={children} reverse />}
            {!direct.length && !children.length && (
              <NoData>Parent and subsidiary links are unavailable in this edition.</NoData>
            )}
          </section>
          <section className="panel">
            <h2>Direct roles and contracts</h2>
            <Relationships rows={projectLinks} reverse />
          </section>
          <section className="panel">
            <h2>Company financing and receipts</h2>
            {facts.map((f, i) => (
              <FactRow key={i} fact={f} />
            ))}
            {!facts.length && (
              <NoData>
                Company-wide financial figures are unavailable here. Use project links to see investment and
                revenue at the relevant scope. No project figure is attributed to the company by association.
              </NoData>
            )}
          </section>
        </div>
        <div className="stack">
          <section className="panel">
            <h2>Geographic footprint</h2>
            <p>{footprint.join(' · ') || 'No linked locations'}</p>
            <p>
              Includes historical roles and subsidiaries. Check the relationship dates before assigning
              current control.
            </p>
            <h3>{unit(roads.length, 'linked project')}</h3>
            {roads.map((r) => (
              <LinkRow
                icon={<Building2 />}
                key={r.id}
                title={r.name}
                link={route('road', r.id)}
                detail={
                  r.model +
                  ' · ' +
                  (r.concessionEnd ? 'Scheduled end ' + date(r.concessionEnd) : 'End not documented')
                }
              />
            ))}
            <h3>{unit(sites.length, 'associated plaza')}</h3>
            {sites.map((t) => (
              <LinkRow
                key={t.id}
                icon={<MapPin />}
                link={route('plaza', t.id)}
                title={t.name}
                detail={t.state}
              />
            ))}
          </section>
        </div>
      </div>
      <SourceList ids={evidence([o, ...direct, ...reverse, ...facts])} />
    </>
  )
}
function Location({ site: s }: { site: Archive }) {
  const { mapTo } = useData()
  return (
    <>
      <Back />
      <div className="title-block">
        <div>
          <span className="eyebrow">Historical plaza location · unverified</span>
          <h1>{s.name}</h1>
        </div>
        <button className="secondary" onClick={() => mapTo(s.id)}>
          <MapPin />
          See on map
        </button>
      </div>
      <section className="panel">
        <h2>{s.state}</h2>
        <DataRows
          rows={[
            ['District', s.district],
            ['Highway label', s.highway],
            ['Section', s.section],
            ['Approximate position', s.point[1] + '° N, ' + s.point[0] + '° E'],
            ['Update recorded (M/D/YYYY)', s.updated],
            ['GIS feature ID', s.id.slice(4)],
          ]}
        />
        <p>
          Historical map reference from the 2024 GatiShakti compilation. Some observations predate that year.
          Current operating status, receipts, tariffs, operators and contracts have not been verified. These
          locations are excluded from the financial catalogue.
        </p>
        <a
          className="text-btn"
          href="https://yashveeeeeeer.github.io/india-geodata/datasets/infra-national-highways/"
          target="_blank"
          rel="noreferrer"
        >
          <Landmark size={16} />
          MoRTH via India Geodata · Toll Plazas
        </a>
      </section>
    </>
  )
}
export function RecordPage({ kind, id }: { kind: string; id: string }) {
  const d = useData()
  const p = d.projects.find((o) => o.id === id),
    t = d.plazas.find((o) => o.id === id),
    o = d.organizations.find((o) => o.id === id),
    s = d.archive.find((o) => o.id === id)
  if (p && kind === 'road') return <Road p={p} />
  if (t && kind === 'plaza') return <Toll t={t} />
  if (o && kind === 'company') return <Company company={o} />
  if (s && kind === 'location') return <Location site={s} />
  return (
    <>
      <Back />
      <h1>Record unavailable</h1>
      <p>This link has no matching record in the current edition.</p>
      <a className="primary" href="#/explore">
        Browse records
      </a>
    </>
  )
}
