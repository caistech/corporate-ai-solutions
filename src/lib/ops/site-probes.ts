// src/lib/ops/site-probes.ts
//
// THE WEBSITE HALF OF THE PORTFOLIO DASHBOARD.
//
// The cockpit already answers "what did it cost" (usage_events, cost_entries). This answers "is it
// up, how fast is it, and is it serving errors" — for every site registered in site_probe_targets.
// The checks themselves are the shared engine (@caistech/health-probe); this file only schedules,
// persists and reports, which is exactly the split that package documents.

import { httpStatusCheck, reachabilityCheck, runChecks } from '@caistech/health-probe'
import type { SupabaseClient } from '@supabase/supabase-js'

export interface SiteTarget {
  slug: string
  url: string
}

export interface ProbeRunResult {
  checked: number
  up: number
  down: number
  failed: number
}

/** Probe every enabled site once and write one row per site. Never throws per-site. */
export async function runSiteProbes(db: SupabaseClient): Promise<ProbeRunResult> {
  console.log('[site-probes] run start')

  const { data: targets, error } = await db
    .from('site_probe_targets')
    .select('slug, url')
    .eq('enabled', true)
    .order('slug', { ascending: true })

  if (error) {
    console.error('[site-probes] target read failed:', error.message)
    throw new Error(`Could not read probe targets: ${error.message}`)
  }

  const rows = (targets ?? []) as SiteTarget[]
  console.log('[site-probes] targets', { count: rows.length })

  // PARALLEL, WITH A 30s CEILING. Measured 2026-12-11: lingo-pure-ai answered 200 in 22 seconds —
  // reachable but painfully slow. A 12s per-probe timeout called that "down", which is the wrong
  // verdict; the site is up and its latency is the finding. Probing sequentially at 30s would blow
  // the function budget for 20 sites, so the sites run concurrently and the result records the
  // latency it actually took.
  const eventRows = await Promise.all(
    rows.map(async (target) => {
      const startedAt = Date.now()
      try {
        const results = await runChecks({ url: target.url }, [reachabilityCheck, httpStatusCheck], {
          timeoutMs: 30_000,
        })
        const latencyMs = Date.now() - startedAt
        const failing = results.find((result) => !result.ok)
        const statusDetail = results.find((result) => result.kind === 'http_status')?.detail?.status
        const httpStatus = typeof statusDetail === 'number' ? statusDetail : null
        return {
          slug: target.slug,
          url: target.url,
          ok: !failing,
          http_status: httpStatus,
          latency_ms: latencyMs,
          severity: failing?.severity ?? (latencyMs > 3_000 ? 'annoying' : 'nice-to-have'),
          fault_domain: failing?.faultDomain ?? null,
          symptom: failing?.symptom ?? null,
          detail: results,
        }
      } catch (probeError) {
        console.error('[site-probes] probe threw', {
          slug: target.slug,
          message: probeError instanceof Error ? probeError.message : String(probeError),
        })
        return null
      }
    }),
  )

  const insertable = eventRows.filter((row): row is NonNullable<typeof row> => row !== null)
  let failed = rows.length - insertable.length

  if (insertable.length > 0) {
    const { error: insertError } = await db.from('site_probe_events').insert(insertable)
    if (insertError) {
      failed += insertable.length
      console.error('[site-probes] event insert failed:', insertError.message)
      return { checked: rows.length, up: 0, down: 0, failed }
    }
  }

  const up = insertable.filter((row) => row.ok).length
  const down = insertable.length - up
  const result = { checked: rows.length, up, down, failed }
  console.log('[site-probes] run complete', result)
  return result
}
