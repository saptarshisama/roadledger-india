// Canonical editorial and /api/catalog data. data/catalog.json. slugs globally unique lowercase kebab-case.
// Optional keys omitted for missing values. No synthetic zeros. Dates YYYY-MM-DD, year/month text in notes if less precise.
// Coordinates [longitude, latitude]. Costs/revenues/funding amounts in nominal crore rupees, rates in rupees. Decimal strings.
export type Status =
  | 'official'
  | 'audited'
  | 'contract'
  | 'corroborated'
  | 'derived'
  | 'estimated'
  | 'unverified'
  | 'disputed'
  | 'company'
export interface Evidence {
  sources: string[]
  notes?: string
}
export interface Source {
  id: string
  title: string
  publisher: string
  url: string
  published?: string
  retrieved: string
  locator: string
  period: string
  method: string
  status: Status
  notes?: string
}
export interface Project extends Evidence {
  id: string
  name: string
  highway: string
  states: string[]
  category: 'National highway' | 'Expressway' | 'State highway' | 'Other'
  start: string
  end: string
  path: [number, number][]
  precision: 'approximate' | 'verified'
  scope: string
  model: string
  status: string
  lengthKm?: string
  started?: string
  opened?: string
  concessionStart?: string
  concessionEnd?: string
  duration?: string
  obligations?: string
  revenueShare?: string
}
export interface Plaza extends Evidence {
  id: string
  name: string
  projectId: string
  state: string
  point: [number, number]
  precision: 'approximate' | 'verified'
  location: string
  traffic?: string
  revenueShare?: string
}
export interface Organization extends Evidence {
  id: string
  name: string
  kind: string
}
export interface Relationship extends Evidence {
  subject: string
  role:
    | 'authority'
    | 'owner'
    | 'operator'
    | 'collector'
    | 'concessionaire'
    | 'contractor'
    | 'maintenance'
    | 'parent'
    | 'lender'
    | 'beneficiary'
    | 'investor'
    | 'trust'
  organizationId: string
  from?: string
  to?: string
  period?: string
}
// subject = project/plaza/organization id. subject has role filled by organizationId.
// projectCost = reported project cost basis unclear; constructionCost = explicitly construction-only.
export type Metric =
  | 'projectCost'
  | 'approvedCost'
  | 'awardCost'
  | 'revisedCost'
  | 'actualExpenditure'
  | 'constructionCost'
  | 'landCost'
  | 'publicContribution'
  | 'privateContribution'
  | 'grant'
  | 'debt'
  | 'equity'
  | 'grossToll'
  | 'annuity'
  | 'maintenance'
  | 'premium'
  | 'revenueShare'
  | 'tollRevenue'
  | 'concessionFee'
export interface Fact extends Evidence {
  subject: string
  metric: Metric
  amount: string
  period: string
  basis: string
  status: Status
}
export interface Rate extends Evidence {
  subject: string
  vehicle: string
  amount: string
  from: string
  to?: string
  status: Status
}
// rate is one-way, plain car class use 'Car' or 'Car / Jeep / Van'. Other qualifications in notes.
export interface Catalog {
  asOf: string
  projects: Project[]
  plazas: Plaza[]
  organizations: Organization[]
  relationships: Relationship[]
  facts: Fact[]
  rates: Rate[]
  sources: Source[]
}
