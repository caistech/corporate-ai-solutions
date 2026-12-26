/**
 * GET /api/admin/ops/model-routes — model-route usage analytics for the Cost Dashboard.
 *
 * Backs the Model Route Usage panel on /admin/ops: the client re-hits this whenever a filter
 * changes (date range / product / provider / model / operation) and re-renders. Read-only
 * aggregation over ai_calls (route-provenance columns + metadata mirror) with the same grouping
 * dimensions and metrics as v_model_route_costs — api calls, token burn, cost, unpriced calls,
 * latency avg/p95, errors, invalid structured output, fallback/retry — plus the unpriced-gap list.
 *
 * Operator-only (ADMIN_EMAILS). /api/admin/* is outside the middleware matcher, so the route gates
 * itself via requireOperator(). Reads use the service-role client (ai_calls is service-role only).
 */
import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { requireOperator } from '@/lib/ops/auth'
import { getModelRouteAnalytics, type ModelRouteFilter } from '@/lib/ops/usage'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export async function GET(req: NextRequest) {
  const gate = await requireOperator()
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status })

  const params = req.nextUrl.searchParams
  const filter: ModelRouteFilter = {
    from: params.get('from') || undefined,
    to: params.get('to') || undefined,
    productSlug: params.get('productSlug') || undefined,
    provider: params.get('provider') || undefined,
    model: params.get('model') || undefined,
    operation: params.get('operation') || undefined,
  }

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  try {
    const analytics = await getModelRouteAnalytics(db, filter)
    return NextResponse.json({ analytics })
  } catch (error) {
    console.error('[ops/model-routes] GET error:', error)
    return NextResponse.json({ error: 'Failed to load model route analytics' }, { status: 500 })
  }
}
