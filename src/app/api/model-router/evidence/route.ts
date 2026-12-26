/**
 * GET /api/model-router/evidence?operation=<op> — scorecard evidence snapshot for one operation.
 *
 * Backs createHttpModelStore().evidenceSource() in product runtimes. Snapshot = the newest
 * model_scorecards row per provider × model × eval_window for the operation, with the newest
 * evidence_version as the snapshot version (the same shape createSupabaseModelStore's
 * evidenceSource() serves). Null when the operation has no scorecards yet.
 *
 * Auth: bearer token === USAGE_INGEST_TOKEN, fails CLOSED when unset. Service-role read.
 */
import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createSupabaseModelStore } from '@caistech/model-router/store'
import { authorisedModelRouterRead } from '@/lib/model-router/auth'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export async function GET(req: NextRequest) {
  if (!authorisedModelRouterRead(req.headers)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const operation = (new URL(req.url).searchParams.get('operation') ?? '').trim()
  if (!operation || operation.length > 120) {
    return NextResponse.json({ error: 'operation is required' }, { status: 400 })
  }
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  try {
    const store = createSupabaseModelStore({ db })
    const snapshot = await store.evidenceSource().load(operation)
    return NextResponse.json({ operation, snapshot }, { headers: { 'cache-control': 'no-store' } })
  } catch (error) {
    console.error('[model-router/evidence] load failed:', error)
    return NextResponse.json({ error: 'Failed to load model-router evidence' }, { status: 500 })
  }
}
