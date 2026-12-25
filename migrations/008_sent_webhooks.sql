-- Už odeslané e-maily k účtu podle event_id webhooku Neon Auth (lib/webhook-once.ts); starší než den maže další odeslání.
CREATE TABLE sent_webhooks (
  event_id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
