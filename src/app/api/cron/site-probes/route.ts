/**
 * /api/cron/site-probes — probe every registered portfolio site and record the result.
 *
 * Auth: CRON_SECRET Bearer token, same contract as /api/cron/cost-sync. The run engine is
 * lib/ops/site-probes.ts; this route is the schedule and the HTTP boundary only.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { runSiteProbes } from '@/lib/ops/site-probes'
import { refreshSiteDeployments } from '@/lib/ops/site-deploys'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

function getDbClient(): SupabaseClient {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

function verifyCronAuth(request: NextRequest): boolean {
  const token = request.headers.get('authorization')?.replace('Bearer ', '')
  return Boolean(process.env.CRON_SECRET) && token === process.env.CRON_SECRET
}

export async function POST(request: NextRequest) {
  if (!verifyCronAuth(request)) {
    console.warn('[cron/site-probes] unauthorized request')
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    console.log('[cron/site-probes] starting run')
    const db = getDbClient()
    const result = await runSiteProbes(db)
    // Which build is live, for the projects we can address. Separate from uptime on purpose: a
    // deploy refresh failure must never turn a healthy site's probe into a failure.
    const deployments = await refreshSiteDeployments(db)
    return NextResponse.json({ success: true, ...result, deployments })
  } catch (error) {
    console.error('[cron/site-probes] fatal error:', error)
    return NextResponse.json({ error: 'Probe run failed' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  return POST(request)
}
