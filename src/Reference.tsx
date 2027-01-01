import { useState, useEffect } from 'react'
import { ArrowDownToLine, ArrowUpRight, Check, ExternalLink, Search, ShieldCheck } from 'lucide-react'
import type { Source, Fact, Project } from '../docs/CONTRACT'
import {
  useData,
  date,
  Cite,
  route,
  states,
  labels,
  money,
  unique,
  statusText,
  Select,
  SourceCard,
  DataRows,
  unit,
  normalize,
  NoData,
  LinkRow,
} from './common'
import { costPerKm, firstCost, eligible } from './finance.mjs'
import { ministry } from './Flow'
import { Bars } from './Records'
import { crossEvidence } from './Tolls'

const reviewUrl = 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2209837&lang=2&reg=48'
const rules = 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=1606078&lang=2&reg=48'
const archive = 'https://yashveeeeeeer.github.io/india-geodata/datasets/infra-national-highways/'
const rs = 'https://sansad.in/getFile/annex/271/AU1219_prheFA.pdf?source=pqars#page=4'
type Series = {
  source: Source
  years: string[]
  states: Record<string, string[]>
  total: string[]
  grandTotal: string[]
  annualPass: (string | null)[]
}
const external = (link: string, caption: string) => (
  <a href={link} target="_blank" rel="noopener noreferrer">
    {caption} <ArrowUpRight size={13} />
  </a>
)
function National() {
  const [series, setSeries] = useState<Series>(),
    [failed, fail] = useState(false)
  const [region, choose] = useState(''),
    [year, pick] = useState('4')
  useEffect(() => {
    fetch('/series.json')
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json()
      })
      .then(setSeries)
      .catch(() => fail(true))
  }, [])
  if (!series)
    return (
      <section className="panel" role="status">
        {failed
          ? 'National series unavailable. Project comparisons remain available.'
          : 'Loading the official series…'}
      </section>
    )
  const names = Object.keys(series.states)
  const rows = (region ? series.states[region] : series.grandTotal).map((amount, i): Fact => ({
    subject: 'india',
    amount,
    period: 'FY ' + series.years[i],
    metric: 'grossToll',
    status: 'official',
    basis: 'NH and expressway user fees',
    sources: [series.source.id],
  }))
  const rank = Object.entries(series.states)
    .map(([state, v]) => ({ state, value: v[Number(year)] }))
    .sort((a, b) => Number(b.value) - Number(a.value))
  return (
    <div className="stack">
      <section className="panel">
        <div className="spread">
          <h2>Annual toll collections</h2>
          <Select label="Select region" value={region} set={choose} all="All India" options={names} />
        </div>
        <p>National highway and expressway user fees · {region || 'India'} · nominal ₹ crore</p>
        <Bars facts={rows} />
        <p className="note">
          The FY 2025–26 national total includes {money(series.total[4])} across jurisdictions and{' '}
          {money(series.annualPass[4]!)} from annual passes. Pass receipts are separate from state figures.
          The series is independent of our project catalogue.
        </p>
        <p>
          {external(rs, 'Rajya Sabha 1219, Annexure B')} omits the unit. We use ₹ crore because all four
          overlapping national totals match {external(ministry, 'Lok Sabha 3159, p. 2')}. The sum of published
          state rows differs from the reported totals by up to ₹0.02 crore, consistent with rounding. We
          preserve the totals as printed.
        </p>
        <details>
          <summary>Unresolved discrepancy for FY 2018–19</summary>
          <p>
            {external(ministry, 'Lok Sabha 3159')} reports ₹26,188.02 crore. The{' '}
            {external(reviewUrl, '2025 ministry review, section 7')} reports ₹25,164.50 crore. The tables do
            not explain the difference. This older year is excluded from the chart.
          </p>
        </details>
        <details>
          <summary>Reporting and extraction details</summary>
          <SourceCard source={series.source} />
        </details>
      </section>
      <section className="panel">
        <div className="spread">
          <h2>Compare regions</h2>
          <Select
            label="Financial year"
            value={year}
            set={pick}
            options={series.years.map((v, i) => [String(i), 'FY ' + v])}
          />
        </div>
        <p>
          {names.length} states and union territories reported in {external(rs, 'Annexure B')}. Source
          geography can vary between years. The change in Delhi’s reported fees does not by itself establish a
          change in traffic.
        </p>
        <div className="rank-list">
          {rank.map(({ state, value }) => (
            <button
              key={state}
              className={'bar' + (region === state ? ' current' : '')}
              onClick={() => {
                choose(state)
                document.querySelector('main')?.scrollTo(0, 0)
              }}
            >
              <span>{state}</span>
              <div className="track">
                <i style={{ width: (100 * Number(value)) / Number(rank[0].value) + '%' }} />
              </div>
              <b>{money(value)}</b>
            </button>
          ))}
        </div>
        <a className="text-btn" href="/series.json" download="nh-user-fees.json">
          <ArrowDownToLine size={16} />
          Download regional data
        </a>
      </section>
    </div>
  )
}
function Comparison() {
  const d = useData()
  const [region, change] = useState(''),
    [model, choose] = useState(''),
    [metric, pick] = useState('cost')
  const roads = d.projects.filter(
    (r) => (!region || r.states.includes(region)) && (!model || r.model === model),
  )
  const periods = unique(
    d.facts
      .filter((f) => f.metric === 'grossToll' && eligible(f.status) && /^FY \d{4}-\d{2}$/.test(f.period))
      .map((f) => f.period),
  )
    .sort()
    .reverse()
  function row(r: Project) {
    const facts = d.facts.filter((f) => f.subject === r.id)
    const found = facts.filter((f) => f.metric === 'grossToll' && f.period === metric && eligible(f.status))
    const cost: Fact | undefined = firstCost(facts, r.id)
    const ratio = costPerKm(cost?.amount, r.lengthKm)
    const f =
      metric === 'expiry' ? undefined : metric === 'cost' ? cost : found.length === 1 ? found[0] : undefined
    const amount =
      metric === 'expiry'
        ? r.concessionEnd && date(r.concessionEnd)
        : metric === 'cost'
          ? ratio && money(ratio) + '/km'
          : f && money(f.amount)
    return { r, f, amount }
  }
  const rows = roads.map(row)
  if (metric === 'expiry')
    rows.sort((a, b) => (a.r.concessionEnd ?? 'z').localeCompare(b.r.concessionEnd ?? 'z'))
  return (
    <section className="panel">
      <div className="spread">
        <h2>Project comparisons</h2>
        <span className="muted">
          {rows.filter((v) => v.amount).length} of {rows.length} match the measure
        </span>
      </div>
      <div className="inline">
        <Select
          label="State comparison"
          value={region}
          all="All states"
          set={change}
          options={states(d.projects)}
        />
        <Select
          label="Model comparison"
          value={model}
          all="All models"
          set={choose}
          options={unique(d.projects.map((p) => p.model))}
        />
        <Select
          label="Measure"
          value={metric}
          set={pick}
          options={[
            ['cost', 'Cost per km'],
            ['expiry', 'Scheduled concession end'],
            ...periods.map((v) => [v, v + ' · gross tolls'] as [string, string]),
          ]}
        />
      </div>
      <p>
        {metric === 'cost'
          ? 'Cost per kilometre divides the indicated nominal amount by the reported road length. Scope and price dates vary. Multiple figures on the same basis are excluded.'
          : metric === 'expiry'
            ? 'Original or reported dates can change after extensions and arbitration. Check individual terms.'
            : 'Annual project collections only. These receipts cannot establish profit.'}{' '}
        These are selected projects. No national estimate is implied.
      </p>
      {!rows.length && <NoData>No projects for this combination.</NoData>}
      {rows.map(({ r, f, amount }) => (
        <article className="compare" key={r.id}>
          <div>
            <a className="action" href={route('road', r.id)}>
              {r.name}
            </a>
            <small>
              {r.model} · {r.states.join(', ')} · {r.lengthKm ? r.lengthKm + ' km' : 'Length unavailable'}
            </small>
          </div>
          <div>
            <strong>{amount || 'Unavailable'}</strong>
            {f && (
              <small>
                {labels[f.metric]} · {f.period} · {statusText[f.status]}
                <br />
                {f.basis}
              </small>
            )}
          </div>
          <Cite ids={unique([...r.sources, ...(f?.sources ?? [])])} />
        </article>
      ))}
    </section>
  )
}
export function Analytics() {
  const [section, pick] = useState(0)
  return (
    <>
      <div className="title-block">
        <div>
          <span className="eyebrow">Public finance</span>
          <h1>Analytics</h1>
          <p>Compare published toll collections or inspect measures for individual projects.</p>
        </div>
      </div>
      <nav className="tab-nav report-tabs" aria-label="Comparison scope">
        {['National and regional', 'Project comparisons'].map((k, i) => (
          <button
            key={k}
            className={section === i ? 'selected' : ''}
            onClick={() => pick(i)}
            aria-pressed={section === i}
          >
            {k}
          </button>
        ))}
      </nav>
      {section === 0 ? <National /> : <Comparison />}
    </>
  )
}

export function Coverage() {
  const d = useData()
  const [state, choose] = useState('')
  const projects = d.projects.filter((r) => !state || r.states.includes(state))
  const sites = d.plazas.filter((t) => !state || t.state === state)
  const feeEvidence = sites.map((t) => crossEvidence(d, t))
  const ids = [...projects, ...sites].map((p) => p.id)
  const linked = unique(d.relationships.filter((l) => ids.includes(l.subject)).map((l) => l.organizationId))
  const entities = state ? d.organizations.filter((o) => linked.includes(o.id)) : d.organizations
  const fields: [string, (p: Project) => boolean][] = [
    ['Cost at any stage', (p) => d.facts.some((f) => f.subject === p.id && f.metric.endsWith('Cost'))],
    [
      'Actual expenditure',
      (p) =>
        d.facts.some((f) => f.subject === p.id && f.metric === 'actualExpenditure' && eligible(f.status)),
    ],
    [
      'Financing information',
      (p) =>
        d.facts.some(
          (f) =>
            f.subject === p.id &&
            ['debt', 'equity', 'privateContribution', 'publicContribution', 'grant'].includes(f.metric),
        ),
    ],
    ['Gross toll collections', (p) => d.facts.some((f) => f.subject === p.id && f.metric === 'grossToll')],
    ['Legal owner', (p) => d.relationships.some((l) => l.subject === p.id && l.role === 'owner')],
    ['Operating company', (p) => d.relationships.some((l) => l.subject === p.id && l.role === 'operator')],
    ['Scheduled concession end', (p) => !!p.concessionEnd],
  ]
  return (
    <>
      <div className="title-block">
        <div>
          <span className="eyebrow">Catalogue · {date(d.asOf)}</span>
          <h1>Data coverage</h1>
          <p>
            Selected projects across {states(d.projects).length} states and union territories. These counts
            describe this edition only.
          </p>
        </div>
        <Select
          label="Coverage by state"
          value={state}
          set={choose}
          all="All states"
          options={states(d.projects)}
        />
      </div>
      <div className="stats">
        {[
          ['Road projects', projects.length],
          ['Toll plazas', sites.length],
          ['Organisations', entities.length],
          [
            'Catalogue sources',
            state
              ? unique(
                  [
                    ...projects,
                    ...sites,
                    ...entities,
                    ...d.facts.filter((f) => ids.includes(f.subject)),
                    ...d.rates.filter((r) => ids.includes(r.subject)),
                    ...d.relationships.filter((r) => ids.includes(r.subject)),
                  ].flatMap((t) => t.sources),
                ).length
              : d.sources.length,
          ],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <div className="columns">
        <div className="stack">
          <section className="panel">
            <h2>Field availability</h2>
            <p>
              Counts indicate that a field has evidence, including historical disclosures. A model or role may
              be inapplicable to some projects.
            </p>
            {fields.map(([title, test]) => {
              const n = projects.filter(test).length
              return (
                <div className="coverage-line" key={title}>
                  <div className="spread">
                    {title}
                    <b>
                      {n} / {projects.length}
                    </b>
                  </div>
                  <div className="track">
                    <i style={{ width: (projects.length ? (100 * n) / projects.length : 0) + '%' }} />
                  </div>
                </div>
              )
            })}
            <h3>Plaza checks</h3>
            <DataRows
              rows={[
                ['Verified position', unit(sites.filter((t) => t.precision === 'verified').length, 'plaza')],
                [
                  'Official flat rates, any date',
                  unit(
                    sites.filter((t) => d.rates.some((r) => r.subject === t.id && eligible(r.status))).length,
                    'plaza',
                  ),
                ],
                [
                  'Official schedule in date at review',
                  unit(feeEvidence.filter((r) => r.active).length, 'plaza'),
                ],
                [
                  'Historic NHAI documents',
                  unit(feeEvidence.filter((r) => r.notices.length).length, 'plaza'),
                ],
                ['Historic entry and exit matrix', unit(feeEvidence.filter((r) => r.matrix).length, 'plaza')],
                ['Linked NHAI archive records', unit(feeEvidence.filter((r) => r.archived).length, 'plaza')],
                ['Collection right or authority', unit(feeEvidence.filter((r) => r.right).length, 'plaza')],
                [
                  'Historical agency appointments',
                  unit(feeEvidence.filter((r) => r.agency.length).length, 'plaza'),
                ],
                [
                  'Estimated or disputed rates',
                  unit(
                    sites.filter((t) => d.rates.some((r) => r.subject === t.id && !eligible(r.status)))
                      .length,
                    'plaza',
                  ),
                ],
                [
                  'Receipts disclosed',
                  unit(
                    sites.filter((t) =>
                      d.facts.some(
                        (f) => f.subject === t.id && ['grossToll', 'tollRevenue'].includes(f.metric),
                      ),
                    ).length,
                    'plaza',
                  ),
                ],
              ]}
            />
          </section>
          <section className="panel">
            <h2>Toll evidence</h2>
            <p>
              Fee categories overlap. Historical sheets and project rights cannot establish a current fare or
              booth contractor. The national archive has separate coverage.
            </p>
            <a href="#/tolls" className="action">
              Open the toll register <ExternalLink size={14} />
            </a>
          </section>
          <section className="panel">
            <h2>Organisations</h2>
            <p>
              Includes authorities, companies, lenders and trusts. A regional filter shows directly linked
              organisations.
            </p>
            <details>
              <summary>Inspect {entities.length} organisations</summary>
              {entities.map((o) => (
                <LinkRow key={o.id} title={o.name} link={route('company', o.id)} detail={o.kind} />
              ))}
            </details>
          </section>
        </div>
        <div className="stack">
          <section className="panel">
            <h2>What is outside the count?</h2>
            <p>
              Background road geometry, {d.archive.length ? d.archive.length + ' ' : ''}historical map
              locations and the parliamentary state series are separate reference layers. Roads absent from
              the catalogue may still appear on the map.
            </p>
            <p>
              Multi-state projects appear in each applicable state and once in the full catalogue. Missing
              entries are unknown. They do not mean zero expenditure or zero tolls.
            </p>
            <a className="text-btn" href="#/sources">
              Review sources and methods <ExternalLink size={15} />
            </a>
          </section>
          <section className="panel">
            <h2>Project records</h2>
            {projects.map((r) => (
              <LinkRow
                key={r.id}
                title={r.name}
                detail={
                  fields.filter(([, test]) => test(r)).length +
                  ' of ' +
                  fields.length +
                  ' fields present · ' +
                  r.states.join(', ')
                }
                link={route('road', r.id)}
              />
            ))}
          </section>
        </div>
      </div>
    </>
  )
}

const financing = [
  [
    'EPC',
    'Engineering, procurement and construction',
    'Government funds stage payments.',
    'The contractor designs and builds against specified outputs, subject to price and scope adjustments.',
    'The public authority retains traffic exposure.',
    'If tolled, the authority holds the right and can appoint an agency.',
    'Contractor during its specified obligations, then the authority arranges upkeep.',
    'Completion and defects provisions govern. The works contract alone creates no toll concession.',
  ],
  [
    'BOT',
    'Build, operate and transfer · toll variant',
    'Private sponsor and lenders arrange finance. A public grant may also be agreed.',
    'The concessionaire undertakes design and delivery.',
    'The concessionaire normally bears demand risk under a toll contract.',
    'The concessionaire has toll rights for the agreed period, subject to premiums, sharing and other terms.',
    'The concessionaire maintains the section over the term.',
    'Operations return under the handback provisions. A government fee can continue.',
  ],
  [
    'HAM',
    'Hybrid annuity model',
    'The standard example has 40% construction support from the authority. The bidder arranges the remaining 60% during construction.',
    'The private developer delivers the contracted work.',
    'The executing agency takes traffic risk.',
    'The authority holds toll rights. The developer receives contractual annuities, interest and maintenance payments.',
    'The concessionaire maintains the road through the term.',
    'Operations revert as agreed. Later maintenance is separately arranged.',
  ],
  [
    'TOT',
    'Toll, operate and transfer',
    'An existing publicly funded highway is offered for an upfront concession payment.',
    'Original construction predates the transaction. Required upgrades follow the contract.',
    'The concessionaire takes exposure to the fees it can collect.',
    'The concessionaire collects fees for the specified term in exchange for the upfront consideration.',
    'The concessionaire operates and maintains the road.',
    'The time-limited rights return under the concession agreement.',
  ],
  [
    'InvIT',
    'Infrastructure investment trust',
    'Investors buy trust units. The trust can invest in project companies or concession rights.',
    'The underlying works or concession contract determines construction risk.',
    'The underlying assets and financing determine investors’ exposure.',
    'The underlying agreement identifies the toll recipient. Unit holders have an interest in distributions, without title to the highway.',
    'The responsible concessionaire or contractor is identified in the underlying deal.',
    'Rights expire under each asset contract. A trust may continue holding other assets.',
  ],
  [
    'Public',
    'Direct public funding',
    'Budgetary funding supports the works. This can include borrowed money.',
    'In an item-rate contract the employer bears quantity risk. The contractor delivers the work.',
    'The public authority bears traffic risk unless it separately assigns rights.',
    'Where fees apply, the authority can contract collection. Central government receipts enter the Consolidated Fund of India.',
    'The authority provides for upkeep, including through maintenance contracts.',
    'No private concession necessarily exists. A fee can continue under the applicable notification.',
  ],
]
export function Models() {
  const [first, setFirst] = useState('BOT'),
    [second, setSecond] = useState('HAM')
  const selectOptions = financing.map((m) => m[0])
  const picked = [first, second].map((k) => financing.find((m) => m[0] === k)!)
  const topics = [
    'Who provides the capital?',
    'Who takes construction risk?',
    'Who bears traffic risk?',
    'Who receives the fees?',
    'Who maintains the road?',
    'What happens at the end?',
  ]
  return (
    <>
      <div className="title-block">
        <div>
          <span className="eyebrow">Financing models</span>
          <h1>How road contracts work</h1>
          <p>
            Compare standard structures. Amendments and individual agreements can change the allocation of
            risk.
          </p>
        </div>
      </div>
      <section className="panel">
        <div className="model-grid">
          {picked.map((m, i) => (
            <div key={i}>
              <Select
                label={i ? 'Second model' : 'First model'}
                value={m[0]}
                set={(v) => {
                  if (i) {
                    if (v === first) setFirst(second)
                    setSecond(v)
                  } else {
                    if (v === second) setSecond(first)
                    setFirst(v)
                  }
                }}
                options={selectOptions}
              />
              <h3>{m[1]}</h3>
            </div>
          ))}
        </div>
        {topics.map((t, i) => (
          <div className="model-row" key={t}>
            <strong>{t}</strong>
            <div className="model-grid">
              {picked.map((m) => (
                <p key={m[0]}>{m[i + 2]}</p>
              ))}
            </div>
          </div>
        ))}
        <div className="note">
          <strong>Who owns the highway?</strong>
          <p>
            National highways vest in the Union under{' '}
            {external(
              'https://upload.indiacode.nic.in/showfile?actid=AC_CEN_30_42_00002_195648_1517807321068&filename=a1956-48.pdf&type=actfile#page=5',
              'section 4 of the National Highways Act',
            )}
            . A time-limited right to operate a road is distinct from title. State roads require separate
            evidence.
          </p>
        </div>
        <p>
          Under BOT annuity terms, the public employer typically holds the toll rights and pays the developer
          an annuity. An InvIT is an investment structure that can coexist with other models.
        </p>
        <p>
          Sources include {external(rules, 'MoRTH on project delivery')},{' '}
          {external(reviewUrl, 'the 2025 review, sections 1.9–1.10')} and{' '}
          {external(ministry, 'Lok Sabha 3159')}.
        </p>
      </section>
    </>
  )
}
export function SourceRegister() {
  const d = useData(),
    [q, search] = useState(''),
    [filter, set] = useState('')
  const result = d.sources.filter(
    (s) =>
      (!filter || s.status === filter) &&
      normalize([s.title, s.publisher, s.id, s.locator].join(' ')).includes(normalize(q)),
  )
  return (
    <>
      <div className="title-block">
        <div>
          <span className="eyebrow">Evidence library</span>
          <h1>Sources and methods</h1>
          <p>
            Inspect the documents behind each project and the reference layers used in the atlas. Open a
            document and choose Check live source to test its current availability. Use the refresh icon in
            the header to load the latest published data.
          </p>
        </div>
        <button className="secondary" onClick={() => d.cite(['download'])}>
          <ArrowDownToLine />
          Download data
        </button>
      </div>
      <section className="panel">
        <h2 className="inline">
          <ShieldCheck size={20} />
          Reading the evidence
        </h2>
        <p>
          Amounts use nominal Indian rupees. One crore is ten million rupees. Scope, period and evidence
          labels belong to each observation. Cost per kilometre divides the disclosed amount by the same
          section’s length, rounded to two decimals.
        </p>
        <details>
          <summary>Evidence labels and limitations</summary>
          <p>
            Company figures are self-reported unless specifically marked audited. A contract records a
            commitment. Officially reported means a public authority published the information. Corroborated
            records have independent supporting evidence. Derived values use disclosed inputs. Estimates,
            disputed observations and unverified details require particular care.
          </p>
          <p>
            The closure diagram requires one stated project cost, a shared source and period, and exactly
            reconciling debt and sponsor figures. We never allocate an unobserved residual. Different
            definitions of cost and overlapping revenue figures stay separate. Published figures can be
            revised. Missing information is unavailable within this edition.
          </p>
        </details>
        <details>
          <summary>Reference sources outside the project catalogue</summary>
          <p>
            {external(rs, 'Rajya Sabha 1219')} · 29 July 2026, Annexure B, pp. 4–5. Five financial years and
            24 jurisdictions. Manual transcription, checked against {external(ministry, 'Lok Sabha 3159')} of
            18 December 2025. See Analytics for unit assumptions and discrepancies.
          </p>
          <p>
            {external(rules, 'MoRTH model guide')} · 12 March 2020, salient features.{' '}
            {external(reviewUrl, 'MoRTH review')} · 30 December 2025, sections 1.9, 1.10 and 7. Used for
            general explanations and published figures only.
          </p>
          <p>
            Map based on{' '}
            {external(
              'https://yashveeeeeeer.github.io/india-geodata/datasets/admin-states/',
              'Survey of India via India Geodata',
            )}{' '}
            (SOI_States, date unverified), {external(archive, 'MoRTH via GatiShakti and India Geodata')}{' '}
            (2024, National Highways and Toll Plazas) and{' '}
            {external('https://www.naturalearthdata.com/', 'Natural Earth')} (Indian view of neighbouring
            countries, rivers). Sources retrieved 31 December 2026 UTC. Simplified geometries are approximate.
            Road colours emphasise selected corridors. Map labels are for orientation.
          </p>
          <p>
            Terrain derived from{' '}
            {external(
              'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
              'Mapzen / AWS elevation data',
            )}{' '}
            with contributions from USGS, NASA, NGA, CGIAR, GMTED and ETOPO1. Indicative shading only.
          </p>
        </details>
      </section>
      <section className="panel">
        <div className="spread">
          <h2>{unit(result.length, 'catalogue document')}</h2>
          <div className="inline">
            <div className="search">
              <Search size={16} />
              <input
                type="search"
                aria-label="Search sources"
                value={q}
                onChange={(e) => search(e.target.value)}
                placeholder="Title or publisher"
              />
            </div>
            <Select
              label="Evidence status"
              value={filter}
              set={set}
              all="All evidence"
              options={unique(d.sources.map((s) => s.status)).map((k) => [
                k,
                statusText[k as Source['status']],
              ])}
            />
          </div>
        </div>
        {result.map((s) => (
          <details key={s.id} className="source-detail">
            <summary>
              {s.title}
              <small>
                {s.publisher} · {s.period}
              </small>
            </summary>
            <SourceCard source={s} />
            <span className="inline">
              <Check size={16} />
              Linked projects
            </span>
            {d.projects
              .filter(
                (p) =>
                  p.sources.includes(s.id) ||
                  [...d.facts, ...d.relationships].some(
                    (f) => f.subject === p.id && f.sources.includes(s.id),
                  ),
              )
              .map((p) => (
                <LinkRow key={p.id} link={route('road', p.id)} title={p.name} />
              ))}
          </details>
        ))}
        {!result.length && <NoData>No matching source. Try another publisher or evidence status.</NoData>}
      </section>
    </>
  )
}
