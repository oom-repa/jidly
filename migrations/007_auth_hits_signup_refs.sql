-- Pokusy o registraci, přihlášení a e-maily z jedné adresy (lib/auth-limit.ts).
-- ip_hash je otisk adresy, ne adresa; řádky starší než den maže další pokus.
CREATE TABLE auth_hits (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind text NOT NULL,
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_hits_lookup_idx ON auth_hits (kind, ip_hash, created_at);
CREATE INDEX auth_hits_created_at_idx ON auth_hits (created_at);

-- Odkud účet přišel (?od=jmeno z odkazu); zapíše se jednou při prvním přihlášení.
CREATE TABLE signup_refs (
  user_id text PRIMARY KEY,
  ref text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
