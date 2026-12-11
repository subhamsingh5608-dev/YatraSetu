-- Optional upgrade (NOT exercised in the dev sandbox, which has no PostGIS). Run on a PostGIS-enabled database.
CREATE EXTENSION IF NOT EXISTS postgis;
ALTER TABLE stops  ADD COLUMN IF NOT EXISTS geog geography(Point,4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(lon, lat),4326)::geography) STORED;
ALTER TABLE depots ADD COLUMN IF NOT EXISTS geog geography(Point,4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(lon, lat),4326)::geography) STORED;
CREATE INDEX IF NOT EXISTS stops_geog  ON stops  USING gist (geog);
CREATE INDEX IF NOT EXISTS depots_geog ON depots USING gist (geog);
-- Then swap the bbox + haversine in StopsController.nearby for: ST_DWithin(geog, ST_MakePoint($lon,$lat)::geography, $radius)
