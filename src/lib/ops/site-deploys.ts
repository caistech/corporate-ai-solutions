// src/lib/ops/site-deploys.ts
//
// WHICH BUILD IS ACTUALLY LIVE. A deployment can be READY while production serves an older commit;
// only the deployed SHA proves it. The cockpit's own gate teaches this ("a stale production is
// healthy — it returns 200 all day"), and the same is true per site.
//
// Refreshed by the site-probe cron. Scoped to the projects we can address today — the four live
// Vercel projects — because the other manifest entries do not carry a reliable Vercel project id.
// A site with no mapping keeps `deploy_sha = NULL` and the page says so; it never guesses.

import type { SupabaseClient } from '@supabase/supabase-js'

const PROJECT_IDS: Record<string, string> = {
  kira: 'prj_itVurDE9CD77K9rGWEQZNDmn33yz',
  'corporate-ai-solutions': 'prj_NaY4ybDsjSmJ7RgBbdD2BILm8nLl',
  pipeline: 'prj_NaY4ybDsjSmJ7RgBbdD2BILm8nLl',
  sayfix: 'prj_4XhoChPYBTFCbEnBLSHODd0QZbIm',
  'lingo-pure-ai': 'prj_nPdou6W4ZhKdD50inhTVb5Mwfnvw',
}

export interface DeployRefreshResult {
  refreshed: number
  failed: number
}

interface VercelDeployment {
  url?: string
  created?: number
  meta?: { githubCommitSha?: string; githubCommitMessage?: string; githubCommitRef?: string }
}

export async function refreshSiteDeployments(db: SupabaseClient): Promise<DeployRefreshResult> {
  // Same credential the admin bypass route already uses in production. TEAM_ID falls back to the
  // known team id, matching that route, because only one team hosts the live projects.
  const token = process.env.VERCEL_TOKEN || process.env.VERCEL_API_TOKEN
  const teamId = process.env.VERCEL_TEAM_ID || 'team_hwN7IFtd2Fo3DCj9C67ZwI1t'
  if (!token) {
    console.warn('[site-deploys] VERCEL_TOKEN unset — deploy SHA refresh skipped')
    return { refreshed: 0, failed: 0 }
  }

  let refreshed = 0
  let failed = 0

  for (const [slug, projectId] of Object.entries(PROJECT_IDS)) {
    try {
      const url = new URL('https://api.vercel.com/v6/deployments')
      url.searchParams.set('projectId', projectId)
      url.searchParams.set('target', 'production')
      url.searchParams.set('limit', '1')
      if (teamId) url.searchParams.set('teamId', teamId)

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok) {
        failed += 1
        console.error('[site-deploys] list failed', { slug, status: response.status })
        continue
      }

      const json = (await response.json()) as { deployments?: VercelDeployment[] }
      const deployment = json.deployments?.[0]
      if (!deployment) {
        failed += 1
        console.warn('[site-deploys] no production deployment', { slug })
        continue
      }

      const sha = deployment.meta?.githubCommitSha ?? null
      const deployedAt =
        typeof deployment.created === 'number' ? new Date(deployment.created).toISOString() : null
      const { error } = await db
        .from('site_probe_targets')
        .update({
          deploy_sha: sha,
          deployed_at: deployedAt,
          deploy_url: deployment.url ? `https://${deployment.url}` : null,
        })
        .eq('slug', slug)

      if (error) {
        failed += 1
        console.error('[site-deploys] update failed', { slug, message: error.message })
        continue
      }
      refreshed += 1
    } catch (error) {
      failed += 1
      console.error('[site-deploys] threw', {
        slug,
        message: error instanceof Error ? error.message : String(error),
      })
    }
  }

  console.log('[site-deploys] complete', { refreshed, failed })
  return { refreshed, failed }
}
