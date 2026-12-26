-- 20261226000000_model_router_slice3b.sql
--
-- MODEL-ROUTER SLICE 3b — call-grain route provenance on ai_calls + the view update it implies.
--
-- WHY. @caistech/usage-meter >=0.4.1 sends routeDecisionId / policyVersion / evidenceVersion on
-- every metered call, but POST /api/ingest/usage validated calls with a strict z.object() that
-- stripped the unknown top-level fields. The values only survived through the metadata jsonb
-- mirror. Dedicated columns make provenance first-class (indexable, selectable, no jsonb
-- extraction), and v_model_route_costs now reads them first, then the metadata mirror, then the
-- joined decision row — so calls recorded before this migration and after it group identically.
--
-- Idempotent: safe to re-run. ai_calls already has RLS enabled with no policies (service-role only).

BEGIN;

ALTER TABLE public.ai_calls
  ADD COLUMN IF NOT EXISTS route_decision_id UUID,
  ADD COLUMN IF NOT EXISTS policy_version    TEXT,
  ADD COLUMN IF NOT EXISTS evidence_version  TEXT;

COMMENT ON COLUMN public.ai_calls.route_decision_id IS
  'Model-router decision that chose this call''s model (joins model_route_decisions.decision_id). NULL when the call was not routed by @caistech/model-router.';
COMMENT ON COLUMN public.ai_calls.policy_version IS
  'Model-router policy version the decision was made under (e.g. 2026-12-21.4+orchestrator).';
COMMENT ON COLUMN public.ai_calls.evidence_version IS
  'Scorecard/evidence snapshot version the decision was made under, when one was supplied.';

-- Backfill from the metadata mirror the meter wrote before these columns existed.
UPDATE public.ai_calls
   SET route_decision_id = (metadata ->> 'routeDecisionId')::uuid
 WHERE route_decision_id IS NULL
   AND metadata ->> 'routeDecisionId' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

UPDATE public.ai_calls
   SET policy_version = nullif(btrim(metadata ->> 'policyVersion'), '')
 WHERE policy_version IS NULL
   AND metadata ? 'policyVersion';

UPDATE public.ai_calls
   SET evidence_version = nullif(btrim(metadata ->> 'evidenceVersion'), '')
 WHERE evidence_version IS NULL
   AND metadata ? 'evidenceVersion';

CREATE INDEX IF NOT EXISTS ai_calls_route_decision_id_idx
  ON public.ai_calls (route_decision_id)
  WHERE route_decision_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ai_calls_policy_version_idx
  ON public.ai_calls (policy_version, started_at DESC)
  WHERE policy_version IS NOT NULL;

-- Cost Dashboard read model (same column list as the Slice 3 view; provenance resolves columns
-- first, then metadata, then the joined decision row).
CREATE OR REPLACE VIEW public.v_model_route_costs AS
SELECT
  c.product_slug,
  c.operation,
  c.provider,
  coalesce(c.model_used, c.model_requested)                                          AS model,
  coalesce(c.policy_version, c.metadata ->> 'policyVersion', d.policy_version)       AS policy_version,
  coalesce(c.evidence_version, c.metadata ->> 'evidenceVersion', d.evidence_version) AS evidence_version,
  coalesce(d.calibrated, false)                                                      AS calibrated,
  count(*)                                                                           AS calls,
  coalesce(sum(c.input_tokens), 0)                                                   AS input_tokens,
  coalesce(sum(c.output_tokens), 0)                                                  AS output_tokens,
  coalesce(sum(c.cache_read_tokens), 0)                                              AS cache_read_tokens,
  coalesce(sum(c.cache_write_tokens), 0)                                             AS cache_write_tokens,
  coalesce(sum(c.input_tokens), 0) + coalesce(sum(c.output_tokens), 0)               AS total_tokens,
  coalesce(sum(c.cost_usd), 0)                                                       AS cost_usd,
  count(*) FILTER (WHERE NOT c.priced)                                               AS unpriced_calls,
  round(avg(c.latency_ms))                                                           AS latency_avg_ms,
  percentile_cont(0.95) WITHIN GROUP (ORDER BY c.latency_ms)                         AS latency_p95_ms,
  count(*) FILTER (WHERE c.status <> 'ok')                                           AS error_calls,
  count(*) FILTER (WHERE c.structured_valid IS FALSE)                                AS invalid_structured_calls,
  count(*) FILTER (WHERE c.attempt > 1)                                              AS fallback_or_retry_calls,
  min(c.started_at)                                                                  AS first_call_at,
  max(c.started_at)                                                                  AS last_call_at
FROM public.ai_calls c
LEFT JOIN public.model_route_decisions d
  ON d.decision_id::text = coalesce(c.route_decision_id::text, c.metadata ->> 'routeDecisionId')
GROUP BY 1, 2, 3, 4, 5, 6, 7;

COMMENT ON VIEW public.v_model_route_costs IS
  'Cost/token-burn/api-call rollup per (product, operation, provider, model, policy_version, evidence_version, calibrated) — the cockpit Cost Dashboard read model for routed model usage. Provenance reads ai_calls columns first, then metadata, then model_route_decisions.';

COMMIT;
