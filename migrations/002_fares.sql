-- Supplemental schedules preserve their own vehicle definitions and archival identities.
CREATE TABLE netc_stations (
  snapshot_id INTEGER NOT NULL, plaza_id TEXT NOT NULL, code TEXT NOT NULL,
  name TEXT NOT NULL, district TEXT NOT NULL, highway TEXT NOT NULL,
  locator TEXT NOT NULL, source TEXT NOT NULL, notes TEXT,
  PRIMARY KEY(snapshot_id,plaza_id),
  UNIQUE(snapshot_id,code),
  FOREIGN KEY(snapshot_id,plaza_id) REFERENCES plazas(snapshot_id,id),
  FOREIGN KEY(snapshot_id,source) REFERENCES sources(snapshot_id,id)
) STRICT;
CREATE TABLE fee_schedules (
  snapshot_id INTEGER NOT NULL REFERENCES snapshots(id),
  id TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('archive','notice')),
  name TEXT NOT NULL, state TEXT NOT NULL, highway TEXT NOT NULL, subject TEXT,
  period TEXT NOT NULL, effective TEXT, valid_to TEXT, notes TEXT,
  PRIMARY KEY(snapshot_id,id),
  FOREIGN KEY(snapshot_id,subject) REFERENCES plazas(snapshot_id,id)
) STRICT;
CREATE TABLE schedule_prices (
  snapshot_id INTEGER NOT NULL, sheet TEXT NOT NULL, vehicle TEXT NOT NULL,
  amount_inr TEXT, amount_paise INTEGER CHECK(amount_paise>0),
  PRIMARY KEY(snapshot_id,sheet,vehicle),
  CHECK((amount_inr IS NULL) = (amount_paise IS NULL)),
  FOREIGN KEY(snapshot_id,sheet) REFERENCES fee_schedules(snapshot_id,id)
) STRICT;
CREATE TABLE schedule_sources (
  snapshot_id INTEGER NOT NULL, sheet TEXT NOT NULL, source TEXT NOT NULL,
  PRIMARY KEY(snapshot_id,sheet,source),
  FOREIGN KEY(snapshot_id,sheet) REFERENCES fee_schedules(snapshot_id,id),
  FOREIGN KEY(snapshot_id,source) REFERENCES sources(snapshot_id,id)
) STRICT;
CREATE TABLE fare_matrices (
  snapshot_id INTEGER NOT NULL, id TEXT NOT NULL, subject TEXT NOT NULL,
  period TEXT NOT NULL, notes TEXT,
  PRIMARY KEY(snapshot_id,id),
  FOREIGN KEY(snapshot_id,subject) REFERENCES projects(snapshot_id,id)
) STRICT;
CREATE TABLE matrix_sources (
  snapshot_id INTEGER NOT NULL, matrix TEXT NOT NULL, source TEXT NOT NULL,
  PRIMARY KEY(snapshot_id,matrix,source),
  FOREIGN KEY(snapshot_id,matrix) REFERENCES fare_matrices(snapshot_id,id),
  FOREIGN KEY(snapshot_id,source) REFERENCES sources(snapshot_id,id)
) STRICT;
CREATE TABLE matrix_stops (
  snapshot_id INTEGER NOT NULL, matrix TEXT NOT NULL, code TEXT NOT NULL,
  name TEXT NOT NULL, plaza_id TEXT,
  PRIMARY KEY(snapshot_id,matrix,code),
  FOREIGN KEY(snapshot_id,matrix) REFERENCES fare_matrices(snapshot_id,id),
  FOREIGN KEY(snapshot_id,plaza_id) REFERENCES plazas(snapshot_id,id)
) STRICT;
CREATE TABLE matrix_prices (
  snapshot_id INTEGER NOT NULL, matrix TEXT NOT NULL,
  origin TEXT NOT NULL, destination TEXT NOT NULL,
  vehicle TEXT NOT NULL, page INTEGER NOT NULL CHECK(page>0),
  amount_inr TEXT NOT NULL, amount_paise INTEGER NOT NULL CHECK(amount_paise>0),
  PRIMARY KEY(snapshot_id,matrix,origin,destination,vehicle),
  CHECK(origin <> destination),
  FOREIGN KEY(snapshot_id,matrix,origin) REFERENCES matrix_stops(snapshot_id,matrix,code),
  FOREIGN KEY(snapshot_id,matrix,destination) REFERENCES matrix_stops(snapshot_id,matrix,code)
) STRICT;
