-- 20261211000001_site_deploy_sha.sql
--
-- THE "IS THIS THE BUILD WE THINK IT IS" SIGNAL. A deployment can be READY while production serves
-- an older commit; only the deployed SHA proves which build is live. Cached on the target row and
-- refreshed by the same ten-minute cron, from the Vercel deployments API for the projects we can
-- address (the four live Vercel projects); sites without a known project id show no SHA.

BEGIN;

ALTER TABLE public.site_probe_targets
  ADD COLUMN IF NOT EXISTS deploy_sha     TEXT,
  ADD COLUMN IF NOT EXISTS deployed_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deploy_url     TEXT;

COMMENT ON COLUMN public.site_probe_targets.deploy_sha IS
  'Latest production deployment commit SHA, refreshed by the site-probe cron from the Vercel API. NULL = not resolved.';

COMMIT;
