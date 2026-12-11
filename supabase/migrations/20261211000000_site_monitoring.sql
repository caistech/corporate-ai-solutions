-- 20261211000000_site_monitoring.sql
--
-- PORTFOLIO SITE HEALTH. The cockpit already aggregates cost and token/API usage; this adds the
-- other half of a monitoring panel: is each site up, how fast is it, and what is its error rate.
--
-- Two tables, deliberately split:
--   site_probe_targets — the registered sites the cron probes (slug + public URL, enable/disable).
--   site_probe_events  — one row per site per probe run; the history the dashboard aggregates.
--
-- RLS on both with NO policy for anon/authenticated: these are operator-only reads through the
-- service role, the same posture as the cost tables. The cron writes with the service role.
--
-- Idempotent: safe to re-run.

BEGIN;

CREATE TABLE IF NOT EXISTS public.site_probe_targets (
  slug        TEXT PRIMARY KEY,
  url         TEXT NOT NULL,
  enabled     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.site_probe_targets IS
  'Registered production sites for the portfolio health monitor. Public URL only; no credentials.';

ALTER TABLE public.site_probe_targets ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.site_probe_events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          TEXT NOT NULL REFERENCES public.site_probe_targets(slug) ON DELETE CASCADE,
  url           TEXT NOT NULL,
  checked_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  ok            BOOLEAN NOT NULL,
  http_status   INTEGER,
  latency_ms    INTEGER,
  severity      TEXT,
  fault_domain  TEXT,
  symptom       TEXT,
  detail        JSONB
);

COMMENT ON TABLE public.site_probe_events IS
  'One row per site per probe run: up/down, HTTP status, latency, fault domain and the human symptom.';

CREATE INDEX IF NOT EXISTS site_probe_events_slug_checked
  ON public.site_probe_events (slug, checked_at DESC);

ALTER TABLE public.site_probe_events ENABLE ROW LEVEL SECURITY;

COMMIT;
