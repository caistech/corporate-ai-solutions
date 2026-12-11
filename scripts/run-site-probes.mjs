#!/usr/bin/env node
//
// Run one portfolio site-probe pass outside the cron (operator tool / local verification).
// Same checks and same rows as /api/cron/site-probes; useful when the cron secret is not local.
//
// Usage:
//   node --env-file=.env.local scripts/run-site-probes.mjs

import { httpStatusCheck, reachabilityCheck, runChecks } from '@caistech/health-probe';
import { createClient } from '@supabase/supabase-js';

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const { data: targets, error } = await db
  .from('site_probe_targets')
  .select('slug, url')
  .eq('enabled', true)
  .order('slug');
if (error) throw new Error(error.message);

const rows = await Promise.all(
  (targets ?? []).map(async (target) => {
    const startedAt = Date.now();
    const results = await runChecks({ url: target.url }, [reachabilityCheck, httpStatusCheck], {
      timeoutMs: 30000,
    });
    const latencyMs = Date.now() - startedAt;
    const failing = results.find((result) => !result.ok);
    const statusDetail = results.find((result) => result.kind === 'http_status')?.detail?.status;
    console.log(
      `[run-site-probes] ${failing ? 'DOWN' : latencyMs > 3000 ? 'SLOW' : 'UP  '} ${target.slug} ${latencyMs}ms${failing ? ` — ${failing.symptom}` : ''}`,
    );
    return {
      slug: target.slug,
      url: target.url,
      ok: !failing,
      http_status: typeof statusDetail === 'number' ? statusDetail : null,
      latency_ms: latencyMs,
      severity: failing?.severity ?? (latencyMs > 3000 ? 'annoying' : 'nice-to-have'),
      fault_domain: failing?.faultDomain ?? null,
      symptom: failing?.symptom ?? null,
      detail: results,
    };
  }),
);

const { error: insertError } = await db.from('site_probe_events').insert(rows);
if (insertError) throw new Error(insertError.message);
const up = rows.filter((row) => row.ok).length;
console.log(`[run-site-probes] complete: ${up} up, ${rows.length - up} down, ${rows.length} targets`);
