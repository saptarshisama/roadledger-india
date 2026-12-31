-- One reviewed edition plus lossless, snapshot-scoped relational projections.
CREATE TABLE snapshots (
    id INTEGER PRIMARY KEY,
    as_of TEXT NOT NULL,
    imported_at TEXT NOT NULL,
    sha256 TEXT NOT NULL UNIQUE CHECK(length(sha256) = 64),
    payload TEXT NOT NULL CHECK(json_valid(payload))
) STRICT;

CREATE TABLE sources (
    snapshot_id INTEGER NOT NULL REFERENCES snapshots(id),
    id TEXT NOT NULL,
    title TEXT NOT NULL,
    publisher TEXT NOT NULL,
    url TEXT NOT NULL,
    published TEXT,
    retrieved TEXT NOT NULL,
    locator TEXT NOT NULL,
    period TEXT NOT NULL,
    method TEXT NOT NULL,
    status TEXT NOT NULL,
    notes TEXT,
    PRIMARY KEY(snapshot_id, id)
) STRICT;

-- Every evidence-bearing row has one record. Internal keys containing '#'
-- cannot collide with the globally unique public slugs.
CREATE TABLE records (
    snapshot_id INTEGER NOT NULL REFERENCES snapshots(id),
    id TEXT NOT NULL,
    kind TEXT NOT NULL CHECK(kind IN ('projects','plazas','organizations','relationships','facts','rates')),
    ordinal INTEGER NOT NULL CHECK(ordinal >= 0),
    notes TEXT,
    PRIMARY KEY(snapshot_id, id),
    UNIQUE(snapshot_id, kind, ordinal)
) STRICT;

CREATE TABLE citations (
    snapshot_id INTEGER NOT NULL,
    record_id TEXT NOT NULL,
    source_id TEXT NOT NULL,
    PRIMARY KEY(snapshot_id, record_id, source_id),
    FOREIGN KEY(snapshot_id, record_id) REFERENCES records(snapshot_id, id),
    FOREIGN KEY(snapshot_id, source_id) REFERENCES sources(snapshot_id, id)
) STRICT;
CREATE INDEX citations_by_source ON citations(snapshot_id, source_id);

CREATE TABLE entities (
    snapshot_id INTEGER NOT NULL,
    id TEXT NOT NULL,
    name TEXT NOT NULL,
    PRIMARY KEY(snapshot_id, id),
    FOREIGN KEY(snapshot_id, id) REFERENCES records(snapshot_id, id)
) STRICT;

-- A label scopes a reported highway number to its category. It is not proof
-- of nationwide continuity or a geometrically complete road.
CREATE TABLE roads (
    snapshot_id INTEGER NOT NULL REFERENCES snapshots(id),
    highway TEXT NOT NULL,
    category TEXT NOT NULL,
    PRIMARY KEY(snapshot_id, highway, category)
) STRICT;

CREATE TABLE projects (
    snapshot_id INTEGER NOT NULL,
    id TEXT NOT NULL,
    highway TEXT NOT NULL,
    category TEXT NOT NULL,
    start_place TEXT NOT NULL,
    end_place TEXT NOT NULL,
    precision TEXT NOT NULL CHECK(precision IN ('approximate','verified')),
    scope TEXT NOT NULL,
    model TEXT NOT NULL,
    status TEXT NOT NULL,
    length_km TEXT,
    started TEXT,
    opened TEXT,
    PRIMARY KEY(snapshot_id, id),
    FOREIGN KEY(snapshot_id, id) REFERENCES entities(snapshot_id, id),
    FOREIGN KEY(snapshot_id, highway, category) REFERENCES roads(snapshot_id, highway, category)
) STRICT;
CREATE INDEX projects_by_road ON projects(snapshot_id, highway, category);

CREATE TABLE project_states (
    snapshot_id INTEGER NOT NULL,
    project_id TEXT NOT NULL,
    state TEXT NOT NULL,
    PRIMARY KEY(snapshot_id, project_id, state),
    FOREIGN KEY(snapshot_id, project_id) REFERENCES projects(snapshot_id, id)
) STRICT;
CREATE INDEX projects_by_state ON project_states(snapshot_id, state);

CREATE TABLE project_vertices (
    snapshot_id INTEGER NOT NULL,
    project_id TEXT NOT NULL,
    vertex INTEGER NOT NULL CHECK(vertex >= 0),
    longitude REAL NOT NULL CHECK(longitude BETWEEN -180 AND 180),
    latitude REAL NOT NULL CHECK(latitude BETWEEN -90 AND 90),
    PRIMARY KEY(snapshot_id, project_id, vertex),
    FOREIGN KEY(snapshot_id, project_id) REFERENCES projects(snapshot_id, id)
) STRICT;

-- Store terms only if disclosed. Terms by themselves do not prove
-- the concession remains active or that money changed hands.
CREATE TABLE contract_terms (
    snapshot_id INTEGER NOT NULL,
    project_id TEXT NOT NULL,
    concession_start TEXT,
    concession_end TEXT,
    duration TEXT,
    obligations TEXT,
    revenue_share TEXT,
    PRIMARY KEY(snapshot_id, project_id),
    FOREIGN KEY(snapshot_id, project_id) REFERENCES projects(snapshot_id, id),
    CHECK(concession_end >= concession_start)
) STRICT;

CREATE TABLE plazas (
    snapshot_id INTEGER NOT NULL,
    id TEXT NOT NULL,
    project_id TEXT NOT NULL,
    state TEXT NOT NULL,
    longitude REAL NOT NULL CHECK(longitude BETWEEN -180 AND 180),
    latitude REAL NOT NULL CHECK(latitude BETWEEN -90 AND 90),
    precision TEXT NOT NULL CHECK(precision IN ('approximate','verified')),
    location TEXT NOT NULL,
    traffic TEXT,
    revenue_share TEXT,
    PRIMARY KEY(snapshot_id, id),
    FOREIGN KEY(snapshot_id, id) REFERENCES entities(snapshot_id, id),
    FOREIGN KEY(snapshot_id, project_id, state)
        REFERENCES project_states(snapshot_id, project_id, state)
) STRICT;
CREATE INDEX plazas_by_point ON plazas(snapshot_id, longitude, latitude);
CREATE INDEX plazas_by_project ON plazas(snapshot_id, project_id);

CREATE TABLE organizations (
    snapshot_id INTEGER NOT NULL,
    id TEXT NOT NULL,
    kind TEXT NOT NULL,
    PRIMARY KEY(snapshot_id, id),
    FOREIGN KEY(snapshot_id, id) REFERENCES entities(snapshot_id, id)
) STRICT;

CREATE TABLE relationships (
    snapshot_id INTEGER NOT NULL,
    id TEXT NOT NULL,
    subject TEXT NOT NULL,
    role TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    valid_from TEXT,
    valid_to TEXT,
    period TEXT,
    PRIMARY KEY(snapshot_id, id),
    FOREIGN KEY(snapshot_id, id) REFERENCES records(snapshot_id, id),
    FOREIGN KEY(snapshot_id, subject) REFERENCES entities(snapshot_id, id),
    FOREIGN KEY(snapshot_id, organization_id) REFERENCES organizations(snapshot_id, id),
    CHECK(valid_to >= valid_from),
    CHECK(subject <> organization_id)
) STRICT;
CREATE INDEX roles_by_subject ON relationships(snapshot_id, subject, role);
CREATE INDEX roles_by_organization ON relationships(snapshot_id, organization_id, role);

-- Preserve exact display precision alongside integer paise. Do not add
-- figures across subjects, accounting bases or reporting periods.
CREATE TABLE facts (
    snapshot_id INTEGER NOT NULL,
    id TEXT NOT NULL,
    subject TEXT NOT NULL,
    metric TEXT NOT NULL,
    amount_inr_crore TEXT NOT NULL,
    amount_paise INTEGER NOT NULL CHECK(amount_paise >= 0),
    period TEXT NOT NULL,
    basis TEXT NOT NULL,
    status TEXT NOT NULL,
    PRIMARY KEY(snapshot_id, id),
    FOREIGN KEY(snapshot_id, id) REFERENCES records(snapshot_id, id),
    FOREIGN KEY(snapshot_id, subject) REFERENCES entities(snapshot_id, id)
) STRICT;
CREATE INDEX facts_by_subject ON facts(snapshot_id, subject, metric, period);

CREATE TABLE rates (
    snapshot_id INTEGER NOT NULL,
    id TEXT NOT NULL,
    subject TEXT NOT NULL,
    vehicle TEXT NOT NULL,
    amount_inr TEXT NOT NULL,
    amount_paise INTEGER NOT NULL CHECK(amount_paise >= 0),
    valid_from TEXT NOT NULL,
    valid_to TEXT,
    status TEXT NOT NULL,
    PRIMARY KEY(snapshot_id, id),
    FOREIGN KEY(snapshot_id, id) REFERENCES records(snapshot_id, id),
    FOREIGN KEY(snapshot_id, subject) REFERENCES plazas(snapshot_id, id),
    CHECK(valid_to >= valid_from)
) STRICT;
CREATE INDEX rates_by_subject ON rates(snapshot_id, subject, vehicle, valid_from);

CREATE VIEW funding_events AS
    SELECT * FROM facts WHERE metric IN ('publicContribution','privateContribution','grant','debt','equity');

CREATE VIEW revenue_records AS
    SELECT * FROM facts WHERE metric IN ('grossToll','tollRevenue','revenueShare','annuity','premium','concessionFee');
