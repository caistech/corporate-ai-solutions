/**
 * GET /api/model-router/policy — the merged model-router policy for product runtimes.
 *
 * Products read this through @caistech/model-router/store's createHttpModelStore() instead of
 * shipping a policy change as a release: a promotion applied in the cockpit (model_operations)
 * reaches a consumer on its next cache refresh. The policy is the same validated shape
 * createSupabaseModelStore().loadPolicy() returns — model_operations merged over the package
 * default policy, with verified model_prices (USD per 1M tokens) — so validatePolicy() passes.
 *
 * Auth: bearer token === USAGE_INGEST_TOKEN (same shared token as POST /api/ingest/usage). Fails
 * CLOSED when unset. /api/model-router/* sits outside the operator middleware matcher, so this
 * token check is the gate. Reads use the service-role client (policy tables are service-role only).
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
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  try {
    const store = createSupabaseModelStore({ db })
    const policy = await store.loadPolicy(true)
    return NextResponse.json({ policy }, { headers: { 'cache-control': 'no-store' } })
  } catch (error) {
    console.error('[model-router/policy] load failed:', error)
    return NextResponse.json({ error: 'Failed to load model-router policy' }, { status: 500 })
  }
}
