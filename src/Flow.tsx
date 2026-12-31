import { useState } from 'react'
import { ArrowRight, Banknote, CarFront, CircleHelp, Landmark, Route, WalletCards } from 'lucide-react'
import type { Fact, Project, Relationship } from '../docs/CONTRACT'
import {
  route,
  date,
  useData,
  collectionTerms,
  Select,
  FactRow,
  Cite,
  NoData,
  money,
  labels,
  roleText,
  unique,
  DataRows,
  missing,
} from './common'
import { matchedPlan, eligible } from './finance.mjs'
import { Bars } from './Records'

export const ministry =
  'https://sansad.in/getFile/loksabhaquestions/annex/186/AU3159_OcAAK8.pdf?source=pqals#page=2'
function Parties({ road, role }: { road: Project; role: Relationship['role'] }) {
  const d = useData(),
    matches = d.relationships.filter((r) => r.subject === road.id && r.role === role)
  if (!matches.length) return <span className="faint">Not identified</span>
  return (
    <>
      {matches.map((r, i) => (
        <div key={i} className="party">
          <a className="action" href={route('company', r.organizationId)}>
            {d.organizations.find((o) => o.id === r.organizationId)?.name}
          </a>
          <Cite ids={r.sources} />
          {r.period && <small>{r.period}</small>}
          {r.notes && <small>{r.notes}</small>}
        </div>
      ))}
    </>
  )
}
const inputs = ['equity', 'privateContribution', 'debt', 'grant', 'publicContribution']
const transfers = ['revenueShare', 'premium', 'annuity', 'maintenance', 'concessionFee', 'contractRemittance']
function Sankey({ parts, cost }: { parts: Fact[]; cost: Fact }) {
  const [selected, select] = useState(0)
  const a = (Number(parts[0].amount) / Number(cost.amount)) * 150
  return (
    <section className="panel plan">
      <div className="spread">
        <h2>Financing at close</h2>
        <Cite ids={unique([cost, ...parts].flatMap((f) => f.sources))} />
      </div>
      <p>
        Planned funding, {cost.period}. Band widths follow the disclosed amounts. Select a source to inspect
        its terms.
      </p>
      <div className="sankey">
        <div className="funds">
          {parts.map((f, i) => (
            <button key={f.metric} aria-pressed={selected === i} onClick={() => select(i)}>
              <span>{labels[f.metric]}</span>
              <strong>{money(f.amount)}</strong>
            </button>
          ))}
        </div>
        <svg
          viewBox="0 0 260 240"
          preserveAspectRatio="none"
          aria-label="Planned financing joins the reported project cost"
          role="img"
        >
          <path
            opacity={selected === 0 ? 1 : 0.45}
            fill="#9bbef9"
            d={
              'M0 8 C120 8 140 45 260 45 V' +
              (45 + a) +
              ' C140 ' +
              (45 + a) +
              ' 120 ' +
              (8 + a) +
              ' 0 ' +
              (8 + a) +
              'Z'
            }
          />
          <path
            opacity={selected === 1 ? 1 : 0.45}
            fill="#83d1c1"
            d={
              'M0 ' +
              (82 + a) +
              ' C120 ' +
              (82 + a) +
              ' 140 ' +
              (45 + a) +
              ' 260 ' +
              (45 + a) +
              ' V195 C140 195 120 232 0 232Z'
            }
          />
          <rect x="0" y="8" width="7" height={a} rx="2" fill="#245ede" />
          <rect x="0" y={82 + a} width="7" height={150 - a} rx="2" fill="#098873" />
          <rect x="253" y="45" width="7" height="150" rx="2" fill="#20395a" />
        </svg>
        <div className="total">
          <span>Project cost</span>
          <strong>{money(cost.amount)}</strong>
          <small>At financial close</small>
        </div>
      </div>
      <FactRow fact={parts[selected]} />
      <small>
        These amounts reconcile to the financing plan. Actual drawdowns and subsequent cost revisions require
        separate evidence.
      </small>
    </section>
  )
}
function Construction({ road: p, facts }: { road: Project; facts: Fact[] }) {
  const plan: { parts: Fact[]; cost: Fact } | null = matchedPlan(facts)
  const rows = facts.filter(
    (f) => inputs.includes(f.metric) || f.metric.endsWith('Cost') || f.metric === 'actualExpenditure',
  )
  const other = rows.filter((f) => !plan?.parts.includes(f))
  return (
    <div className="columns">
      <div className="stack">
        {plan ? (
          <Sankey {...plan} />
        ) : (
          <section className="panel">
            <h2>Construction finance</h2>
            <div className="flow-chain">
              <div>
                <Landmark />
                <span>Public funding</span>
                <strong>
                  {rows.some((f) => ['grant', 'publicContribution'].includes(f.metric))
                    ? 'See disclosures'
                    : 'Unknown'}
                </strong>
              </div>
              <div>
                <WalletCards />
                <span>Private funding</span>
                <strong>
                  {rows.some((f) => inputs.slice(0, 2).includes(f.metric)) ? 'See disclosures' : 'Unknown'}
                </strong>
              </div>
              <div>
                <Banknote />
                <span>Debt</span>
                <strong>{rows.some((f) => f.metric === 'debt') ? 'See disclosures' : 'Unknown'}</strong>
              </div>
            </div>
            <p>
              The available evidence does not reconcile a complete financing plan for this scope. No shares
              have been inferred from the {p.model} model.
            </p>
          </section>
        )}
        <section className="panel">
          <h2>Cost and funding disclosures</h2>
          <p>
            Each figure has its own scope. Adding project costs, spending and funding together would
            double-count money.
          </p>
          {other.map((f, i) => (
            <FactRow key={i} fact={f} />
          ))}
          {!other.length && <NoData>No amounts documented at this stage.</NoData>}
        </section>
      </div>
      <div className="stack">
        <section className="panel">
          <h2>Parties to the project</h2>
          <DataRows
            rows={(['owner', 'authority', 'concessionaire', 'contractor', 'investor', 'lender'] as const).map(
              (role) => [roleText[role], <Parties road={p} role={role} />],
            )}
          />
        </section>
        <section className="panel">
          <h2>What the project covers</h2>
          <p>{p.scope}</p>
          <Cite ids={p.sources} />
        </section>
      </div>
    </div>
  )
}
function Receipts({ road: p }: { road: Project }) {
  const d = useData()
  const [chosen, pick] = useState(p.id)
  const sites = d.plazas.filter((t) => t.projectId === p.id)
  const receipts = d.facts.filter(
    (f) => f.subject === chosen && ['grossToll', 'tollRevenue'].includes(f.metric),
  )
  const remitted = d.facts.filter((f) => f.subject === chosen && transfers.includes(f.metric))
  const right = d.relationships.some((r) => r.subject === p.id && r.role === 'collectionRight')
  const annual = receipts
    .filter((f) => f.metric === 'grossToll' && /^FY \d{4}-\d{2}$/.test(f.period) && eligible(f.status))
    .sort((a, b) => a.period.localeCompare(b.period))
  return (
    <div className="stack">
      <section className="panel">
        <h2>From the toll gate to the contract</h2>
        <div className="flow-chain">
          <div>
            <CarFront />
            <span>Road users</span>
            <strong>Pay applicable tariff</strong>
          </div>
          <ArrowRight />
          <div>
            <Banknote />
            <span>{right ? 'Collection right' : 'Named collection agency'}</span>
            <Parties road={p} role={right ? 'collectionRight' : 'collector'} />
          </div>
          <ArrowRight />
          <div>
            <WalletCards />
            <span>Right to receipts</span>
            <Parties road={p} role="beneficiary" />
          </div>
        </div>
        <p>
          Arrows show contractual roles only. A collection agency is shown where separately documented and can
          vary by plaza. A right to receipts does not establish how much the recipient kept.
        </p>
      </section>
      <div className="columns">
        <section className="panel">
          <h2>Reported receipts</h2>
          <Select
            label="Receipt scope"
            value={chosen}
            set={pick}
            options={[
              [p.id, 'Whole project'],
              ...sites.map((t) => [t.id, t.name + ' · plaza'] as [string, string]),
            ]}
          />
          {annual.length > 1 && <Bars facts={annual} />}
          {receipts.map((f, i) => (
            <FactRow key={i} fact={f} />
          ))}
          {!receipts.length && <NoData>Receipts are unavailable for this selection.</NoData>}
          {chosen !== p.id && (
            <a className="text-btn" href={route('plaza', chosen)}>
              Inspect this plaza <ArrowRight size={15} />
            </a>
          )}
        </section>
        <section className="panel">
          <h2>What happens next?</h2>
          <p>{collectionTerms(p.revenueShare) || missing}</p>
          <Cite ids={p.sources} />
          {remitted.map((f, i) => (
            <FactRow key={i} fact={f} />
          ))}
          <h3>Remaining obligations</h3>
          <p>{p.obligations || missing}</p>
          <p className="note">
            Maintenance, debt service, taxes and other charges can reduce available cash. The evidence here
            cannot establish final government retention or operator profit.
          </p>
        </section>
      </div>
    </div>
  )
}
function Taxpayer({ road: p, facts }: { road: Project; facts: Fact[] }) {
  const d = useData()
  const national =
    p.category === 'National highway' ||
    d.relationships.some((r) => r.subject === p.id && r.role === 'owner' && r.organizationId === 'union')
  const forMetrics = (keys: string[]) =>
    facts.filter((f) => keys.includes(f.metric)).map((f, i) => <FactRow key={i} fact={f} />)
  const support = forMetrics(['publicContribution', 'grant'])
  const spending = forMetrics(['actualExpenditure'])
  const funding = forMetrics(['privateContribution', 'equity'])
  const debt = forMetrics(['debt'])
  return (
    <div className="columns">
      <div className="stack">
        <section className="panel">
          <h2>What public support was disclosed?</h2>
          <p>{p.scope}</p>
          <Cite ids={p.sources} />
          {support.length ? (
            support
          ) : (
            <NoData>No separate grant or public contribution amount is documented here.</NoData>
          )}
          <p>
            A grant award alone cannot establish payment. The share funded from tax receipts needs separate
            evidence.
          </p>
          <h3>How much was spent across all payers?</h3>
          {spending.length ? (
            <>
              {spending}
              <p>
                There is no breakdown by payer in this record. The full amount cannot be attributed to
                taxpayers.
              </p>
            </>
          ) : (
            <NoData>
              No expenditure figure is documented. An approval or award does not establish spending.
            </NoData>
          )}
          <div className="sponsor-funds">
            <h3>What did sponsors commit?</h3>
            {funding.length ? funding : <NoData>No separate sponsor contribution is documented.</NoData>}
          </div>
          <div className="borrowing">
            <h3>What borrowing was disclosed?</h3>
            {debt.length ? (
              <>
                {debt}
                <Parties road={p} role="lender" />
                <p>
                  A loan can finance a public or a private borrower. A lending commitment does not establish
                  that funds were drawn.
                </p>
              </>
            ) : (
              <NoData>No loan amount is documented.</NoData>
            )}
          </div>
        </section>
        <section className="panel">
          <h2>Why can fees continue?</h2>
          {national ? (
            <p>
              Where notified, national highway fees follow the applicable rules and agreement. When a
              concession ends, collection can return to the government. Central government receipts go into
              the Consolidated Fund of India, with road spending decided through budgets. This general rule
              does not establish that this section is tolled.{' '}
              <a href={ministry} target="_blank" rel="noreferrer">
                Lok Sabha 3159, part (b)
              </a>
            </p>
          ) : (
            <p>
              Check the state notification and the individual agreement to establish which fees apply on this
              road.
            </p>
          )}
          <h3>Who benefits, and does government get a share?</h3>
          <Parties road={p} role="beneficiary" />
          <p>{collectionTerms(p.revenueShare) || missing}</p>
          <Cite ids={p.sources} />
          {forMetrics(transfers)}
        </section>
      </div>
      <div className="stack">
        <section className="panel">
          <h2>What do road users receive?</h2>
          <DataRows
            rows={[
              ['Section', p.start + ' → ' + p.end],
              ['Length', p.lengthKm && p.lengthKm + ' km'],
              ['Status', p.status],
              ['Responsible operator', <Parties road={p} role="operator" />],
              ['Scheduled end', p.concessionEnd && date(p.concessionEnd)],
            ]}
          />
          <p>{p.notes}</p>
          <h3>Maintenance obligations</h3>
          <p>{p.obligations || missing}</p>
          <Cite ids={p.sources} />
        </section>
        <section className="panel">
          <h2 className="inline">
            <CircleHelp size={20} />
            What remains unknown?
          </h2>
          <p>
            These records do not establish a complete split of each toll rupee, the final return on invested
            capital, or the value of time saved. Measuring service quality would require independent
            performance and safety data.
          </p>
        </section>
      </div>
    </div>
  )
}
export function FlowPage({ id }: { id?: string }) {
  const d = useData()
  const [tab, choose] = useState(0)
  const p =
    d.projects.find((r) => r.id === (id || 'kishangarh-gulabpura')) || (!id ? d.projects[0] : undefined)
  if (!p)
    return (
      <>
        <h1>Project unavailable</h1>
        <a className="text-btn" href="#/explore">
          Choose a project
        </a>
      </>
    )
  const facts = d.facts.filter((f) => f.subject === p.id)
  return (
    <>
      <div className="title-block">
        <div>
          <span className="eyebrow">Project finance</span>
          <h1>Follow the money</h1>
          <p>Trace the financing plan, toll rights and public obligations for one stretch of road.</p>
        </div>
        <Select
          className="project-select"
          label="Select project"
          options={d.projects.map((r) => [r.id, r.name])}
          value={p.id}
          set={(v) => {
            location.hash = '/money/' + v
          }}
        />
      </div>
      <div className="project-head">
        <Route />
        <strong>{p.name}</strong>
        <span>
          {p.highway} · {p.model}
        </span>
        <a className="text-btn" href={route('road', p.id)}>
          Project record <ArrowRight size={16} />
        </a>
      </div>
      <nav className="tab-nav report-tabs" aria-label="Money views">
        {['Construction', 'Toll receipts', 'Taxpayer view'].map((t, i) => (
          <button
            key={t}
            className={tab === i ? 'selected' : ''}
            aria-pressed={tab === i}
            onClick={() => choose(i)}
          >
            {t}
          </button>
        ))}
      </nav>
      {tab === 0 ? (
        <Construction road={p} facts={facts} />
      ) : tab === 1 ? (
        <Receipts road={p} />
      ) : (
        <Taxpayer road={p} facts={facts} />
      )}
    </>
  )
}
