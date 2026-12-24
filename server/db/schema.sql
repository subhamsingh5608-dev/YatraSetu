-- YatraSetu schema v1. Plain PostgreSQL (lat/lon doubles). See db/postgis.sql for the PostGIS upgrade.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS sources (          -- data-governance registry (PDF section 9)
  id text PRIMARY KEY, name text NOT NULL, url text, category text, access_method text, auth text,
  licence text, last_checked date, verification text NOT NULL DEFAULT 'unverified'
    CHECK (verification IN ('verified','unverified','stale','unavailable')), refresh text);

CREATE TABLE IF NOT EXISTS import_runs (
  id serial PRIMARY KEY, source_id text REFERENCES sources(id), started_at timestamptz DEFAULT now(), finished_at timestamptz,
  status text NOT NULL DEFAULT 'running', feed_info jsonb, counts jsonb, issues jsonb);

CREATE TABLE IF NOT EXISTS agencies (agency_id text PRIMARY KEY, name text NOT NULL, url text, timezone text, source_id text REFERENCES sources(id));
CREATE TABLE IF NOT EXISTS routes (
  route_id text PRIMARY KEY, agency_id text, short_name text, long_name text, route_type int, source_id text REFERENCES sources(id));
CREATE TABLE IF NOT EXISTS stops (
  stop_id text PRIMARY KEY, code text, name text NOT NULL, lat double precision NOT NULL, lon double precision NOT NULL, source_id text REFERENCES sources(id));
CREATE TABLE IF NOT EXISTS calendar (
  service_id text PRIMARY KEY, mon bool, tue bool, wed bool, thu bool, fri bool, sat bool, sun bool, start_date date, end_date date);
CREATE TABLE IF NOT EXISTS calendar_dates (service_id text, date date, exception_type int, PRIMARY KEY (service_id, date));
CREATE TABLE IF NOT EXISTS trips (
  trip_id text PRIMARY KEY, route_id text NOT NULL, service_id text, headsign text, direction_id int, shape_id text);
CREATE TABLE IF NOT EXISTS stop_times (
  trip_id text NOT NULL, stop_sequence int NOT NULL, stop_id text NOT NULL, arrival_s int, departure_s int, PRIMARY KEY (trip_id, stop_sequence));

CREATE INDEX IF NOT EXISTS stops_latlon ON stops (lat, lon);
CREATE INDEX IF NOT EXISTS stops_name_trgm ON stops USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS routes_short_trgm ON routes USING gin (short_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS trips_route ON trips (route_id);
CREATE INDEX IF NOT EXISTS stop_times_stop ON stop_times (stop_id, departure_s);

-- Depots are NOT part of GTFS: they come from DTC/UPSRTC pages and manual confirmation.
CREATE TABLE IF NOT EXISTS depots (
  id text PRIMARY KEY, name text NOT NULL, name_hi text, operator text NOT NULL, zone text, address text,
  lat double precision, lon double precision, stop_name_match text,   -- ILIKE pattern used to find the depot's own bus stop
  note text, source_id text REFERENCES sources(id), verification text NOT NULL DEFAULT 'unverified');
CREATE TABLE IF NOT EXISTS depot_phones (
  id serial PRIMARY KEY, depot_id text REFERENCES depots(id) ON DELETE CASCADE, label text, number text NOT NULL,
  status text NOT NULL CHECK (status IN ('SCHEDULED','UNVERIFIED','UNAVAILABLE')));
-- Official depot -> route allotment. Only rows here are 'confirmed'. Proximity is never evidence.
CREATE TABLE IF NOT EXISTS depot_routes (
  id serial PRIMARY KEY, depot_id text REFERENCES depots(id) ON DELETE CASCADE, route_id text,  -- GTFS route_id, nullable for non-GTFS services
  label text, first_bus text, last_bus text, timing_status text NOT NULL DEFAULT 'UNVERIFIED' CHECK (timing_status IN ('SCHEDULED','UNVERIFIED','UNAVAILABLE')),
  evidence text NOT NULL, confirmed_at date);

-- Per-route presentation metadata (notes and status overrides the feed itself cannot express)
CREATE TABLE IF NOT EXISTS route_meta (route_id text PRIMARY KEY, note text, times_status text, stops_status text);
-- Non-GTFS (outstation) services need their own endpoints and stop lists
ALTER TABLE depot_routes ADD COLUMN IF NOT EXISTS from_name text;
ALTER TABLE depot_routes ADD COLUMN IF NOT EXISTS to_name text;
ALTER TABLE depot_routes ADD COLUMN IF NOT EXISTS stops text[];
ALTER TABLE depot_routes ADD COLUMN IF NOT EXISTS operator text;
ALTER TABLE depot_routes ADD COLUMN IF NOT EXISTS note text;

-- Accounts, community media and reports (YatraSetu v1.1)
CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY, email text UNIQUE, phone text UNIQUE, name text NOT NULL, pw_hash text,
  method text NOT NULL CHECK (method IN ('email','phone','google')), created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS media (
  id serial PRIMARY KEY, entity text NOT NULL, kind text NOT NULL CHECK (kind IN ('photo','video')), caption text, file text NOT NULL, mime text NOT NULL, size_bytes int NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')), reason text,
  user_id int NOT NULL REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), reviewed_at timestamptz);
CREATE INDEX IF NOT EXISTS media_entity ON media (entity, status);
CREATE TABLE IF NOT EXISTS media_reports (
  id serial PRIMARY KEY, media_id int NOT NULL REFERENCES media(id) ON DELETE CASCADE, user_id int REFERENCES users(id), reason text NOT NULL, details text, created_at timestamptz NOT NULL DEFAULT now());

-- Bookings (demo provider until an operator or aggregator agreement exists)
CREATE TABLE IF NOT EXISTS bookings (
  id serial PRIMARY KEY, ref text UNIQUE NOT NULL, user_id int NOT NULL REFERENCES users(id), client_ref text,
  kind text NOT NULL CHECK (kind IN ('outstation','city')), trip_key text NOT NULL, title text NOT NULL, origin text NOT NULL, destination text NOT NULL,
  travel_date date NOT NULL, depart_s int, seats text[] NOT NULL DEFAULT '{}', passengers jsonb NOT NULL, amount_paise int NOT NULL,
  pay_method text NOT NULL CHECK (pay_method IN ('upi','card','netbanking')), demo boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled')), created_at timestamptz NOT NULL DEFAULT now(), cancelled_at timestamptz,
  UNIQUE (user_id, client_ref));
CREATE INDEX IF NOT EXISTS bookings_trip ON bookings (trip_key) WHERE status='confirmed';
CREATE TABLE IF NOT EXISTS booked_seats (trip_key text NOT NULL, seat text NOT NULL, booking_id int NOT NULL REFERENCES bookings(id) ON DELETE CASCADE, PRIMARY KEY (trip_key, seat));
