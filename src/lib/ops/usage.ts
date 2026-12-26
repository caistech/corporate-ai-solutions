/**
 * Per-product / per-API usage metering — Phase 1 of the smart Cost Dashboard.
 *
 * This is the analytics engine the provider-billing layer (cost_sources/cost_entries) can't be:
 * provider dashboards report a per-provider total but never attribute spend to one of our ~38
 * products. Here, each product reports its own usage (token counts, API calls, characters) via
 * recordUsage(); we resolve the price from model_prices AT WRITE TIME and store the computed
 * cost, so the daily rollup is a trivial SUM and a later price change never rewrites history.
 *
 * The three exports:
 *  - priceForUsage()    — resolve the latest effective USD-per-unit for a provider/model/unit.
 *  - recordUsage()      — price + insert one or many usage events (the product-facing entry point).
 *  - getUsageAnalytics()— server-side sort/filter/aggregate for the dashboard charts.
 *
 * All reads/writes use the SERVICE-ROLE client (usage tables are admin/service-role-only under RLS),
 * so callers pass a service-role SupabaseClient — same contract as lib/ops/sources.ts.
 */
import type { SupabaseClient } from '@supabase/supabase-js'

export const INTERNAL_ORG_ID = '00000000-0000-0000-0000-000000000001'

/** A single usage record a product reports. One LLM call typically emits two (input + output). */
export interface UsageEventInput {
  productSlug: string
  provider: string
  /** Specific model / SKU (e.g. claude-opus-4-8). Null/omitted for non-LLM providers. */
  model?: string | null
  /** Logical operation for grouping (e.g. messages, tts, search). */
  api?: string | null
  /** input_tokens | output_tokens | cache_read_tokens | characters | requests | credits | … */
  unitType: string
  units: number
  organisationId?: string | null
  occurredAt?: string
  metadata?: Record<string, unknown>
  /** Links this unit row to the ai_calls row that produced it (slice 0B). */
  callId?: string | null
}

export interface RecordUsageResult {
  inserted: number
  /** Events for which no price was found — recorded with priced=false, cost_usd=null (not $0). */
  unpriced: number
}

/**
 * The provider's served id usually carries a version suffix the price table does not use:
 * `gpt-4.1-mini-2025-04-14` is served where `gpt-4.1-mini` is priced.
 *
 * Matching the exact string only meant every REAL call recorded as `priced = false` — measured
 * 2026-11-10 on Kira: 28 of 34 events unpriced, all of them the dated id, while the six priced ones
 * were hand-posted with the undated one. An unpriced event is honest ("unknown"), but a product whose
 * entire traffic is unpriced reports $0.00, and a zero is indistinguishable from "this cost nothing".
 */
export function normaliseModelId(model: string | null): string | null {
  if (!model) return null
  return model.trim().replace(/-\d{4}-\d{2}-\d{2}$/, '').replace(/-latest$/i, '')
}

/**
 * Latest USD-per-unit in effect on `onDate` for a provider/model/unit_type. Precedence:
 *   1. exact (provider, model, unit_type)
 *   2. the same model without its version suffix (`-2025-04-14`, `-latest`)
 *   3. provider-wide default (provider, model IS NULL, unit_type)
 * Returns null when nothing matches — the caller records the event as unpriced rather than $0.
 */
export async function priceForUsage(
  db: SupabaseClient,
  provider: string,
  model: string | null,
  unitType: string,
  onDate: string,
): Promise<number | null> {
  const base = db
    .from('model_prices')
    .select('usd_per_unit, model, effective_from')
    .eq('provider', provider.trim().toLowerCase())
    .eq('unit_type', unitType)
    .lte('effective_from', onDate)
    .order('effective_from', { ascending: false })

  const { data, error } = await base
  if (error) {
    console.error('[ops/usage] priceForUsage error:', error)
    return null
  }
  const rows = (data ?? []) as Array<{ usd_per_unit: number; model: string | null }>
  if (rows.length === 0) return null

  // Prefer an exact model match, then the undated sibling, then a provider-wide default.
  const wanted = model?.trim() ?? null
  const exact = rows.find((r) => r.model === wanted)
  if (exact) return Number(exact.usd_per_unit)

  const normalised = normaliseModelId(wanted)
  if (normalised && normalised !== wanted) {
    const sibling = rows.find((r) => r.model === normalised)
    if (sibling) return Number(sibling.usd_per_unit)
  }

  const generic = rows.find((r) => r.model === null)
  return generic ? Number(generic.usd_per_unit) : null
}

/**
 * Price and insert usage events. The product-facing entry point: a product (or a metered shared
 * client) calls this with one or many events; each is priced from model_prices at its event date
 * and stored with its computed cost. Never throws on a pricing miss — the event is recorded
 * unpriced so the gap is visible in the dashboard, not swallowed as $0.
 */
export async function recordUsage(
  db: SupabaseClient,
  events: UsageEventInput | UsageEventInput[],
): Promise<RecordUsageResult> {
  const list = Array.isArray(events) ? events : [events]
  if (list.length === 0) return { inserted: 0, unpriced: 0 }

  const rows: Record<string, unknown>[] = []
  let unpriced = 0
  // One price lookup per distinct (provider, model, unit_type, date) instead of one per event.
  // A single LLM call emits 2-4 events and the route accepts up to 500, so the un-memoised loop
  // was up to 500 sequential round-trips for a handful of distinct prices.
  const priceMemo = new Map<string, number | null>()

  for (const e of list) {
    const provider = e.provider.trim().toLowerCase()
    const model = e.model?.trim() || null
    const occurredAt = e.occurredAt ?? new Date().toISOString()
    const onDate = occurredAt.split('T')[0]

    const memoKey = `${provider}|${model ?? ''}|${e.unitType}|${onDate}`
    let usdPerUnit: number | null
    if (priceMemo.has(memoKey)) {
      usdPerUnit = priceMemo.get(memoKey) as number | null
    } else {
      usdPerUnit = await priceForUsage(db, provider, model, e.unitType, onDate)
      priceMemo.set(memoKey, usdPerUnit)
    }
    const priced = usdPerUnit !== null
    if (!priced) unpriced++

    rows.push({
      product_slug: e.productSlug.trim().toLowerCase(),
      provider,
      model,
      api: e.api?.trim() || null,
      unit_type: e.unitType,
      units: e.units,
      usd_per_unit: usdPerUnit,
      cost_usd: priced ? Number((e.units * (usdPerUnit as number)).toFixed(6)) : null,
      priced,
      organisation_id: e.organisationId ?? INTERNAL_ORG_ID,
      occurred_at: occurredAt,
      metadata: e.metadata ?? {},
      call_id: e.callId ?? null,
    })
  }

  const { error } = await db.from('usage_events').insert(rows as never)
  if (error) {
    console.error('[ops/usage] recordUsage insert error:', error)
    return { inserted: 0, unpriced }
  }
  return { inserted: rows.length, unpriced }
}

// ── Call-grain telemetry (slice 0B) ──────────────────────────────────────────────────────────

/** One observed AI call. Mirrors @caistech/usage-meter's AiCallRecord. */
export interface AiCallInput {
  callId: string
  productSlug: string
  provider: string
  operation: string
  startedAt?: string
  latencyMs?: number | null
  status: string
  environment?: string | null
  modelRequested?: string | null
  modelUsed?: string | null
  operationVersion?: string | null
  errorClass?: string | null
  attempt?: number | null
  rootCallId?: string | null
  fallbackFrom?: string | null
  inputTokens?: number | null
  outputTokens?: number | null
  cacheReadTokens?: number | null
  cacheWriteTokens?: number | null
  structuredValid?: boolean | null
  schemaName?: string | null
  refusalClass?: string | null
  toolsOffered?: number | null
  toolsCalled?: number | null
  toolsWellformed?: number | null
  sessionId?: string | null
  requestId?: string | null
  userRef?: string | null
  /** Route provenance (model-router Slice 3b): dedicated ai_calls columns, metadata fallback. */
  routeDecisionId?: string | null
  policyVersion?: string | null
  evidenceVersion?: string | null
  metadata?: Record<string, unknown>
}

const ROUTE_DECISION_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Normalise a route decision id to a UUID string, or null if it is not one. */
export function normaliseRouteDecisionId(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return ROUTE_DECISION_UUID.test(trimmed) ? trimmed.toLowerCase() : null
}

/** Normalise a policy / evidence version to a trimmed non-empty string, or null. */
export function normaliseProvenanceVersion(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

/**
 * The three route-provenance values for one call: the top-level fields the meter sends, with the
 * metadata mirror as fallback (calls from an older meter carry provenance only in metadata).
 */
export function routeProvenanceColumns(
  call: Pick<AiCallInput, 'routeDecisionId' | 'policyVersion' | 'evidenceVersion' | 'metadata'>,
): {
  route_decision_id: string | null
  policy_version: string | null
  evidence_version: string | null
} {
  const meta = call.metadata ?? {}
  return {
    route_decision_id:
      normaliseRouteDecisionId(call.routeDecisionId) ?? normaliseRouteDecisionId(meta.routeDecisionId),
    policy_version:
      normaliseProvenanceVersion(call.policyVersion) ?? normaliseProvenanceVersion(meta.policyVersion),
    evidence_version:
      normaliseProvenanceVersion(call.evidenceVersion) ?? normaliseProvenanceVersion(meta.evidenceVersion),
  }
}

export interface RecordCallsResult {
  inserted: number
  unpriced: number
}

/**
 * Price and insert call records. Same pricing source as recordUsage, so the two never disagree.
 *
 * `priced` is all-or-nothing: if any token field we hold has no price row, cost_usd stays null.
 * A partial sum would look like a complete cost and be wrong in the direction of "cheaper than it
 * was" — the same reason an unpriced event is never recorded as $0.
 */
export async function recordCalls(
  db: SupabaseClient,
  calls: AiCallInput | AiCallInput[],
): Promise<RecordCallsResult> {
  const list = Array.isArray(calls) ? calls : [calls]
  if (list.length === 0) return { inserted: 0, unpriced: 0 }

  const priceMemo = new Map<string, number | null>()
  const priceFor = async (provider: string, model: string | null, unitType: string, onDate: string) => {
    const key = `${provider}|${model ?? ''}|${unitType}|${onDate}`
    if (priceMemo.has(key)) return priceMemo.get(key) as number | null
    const p = await priceForUsage(db, provider, model, unitType, onDate)
    priceMemo.set(key, p)
    return p
  }

  const rows: Record<string, unknown>[] = []
  let unpriced = 0

  for (const c of list) {
    const provider = c.provider.trim().toLowerCase()
    const model = (c.modelUsed ?? c.modelRequested)?.trim() || null
    const startedAt = c.startedAt ?? new Date().toISOString()
    const onDate = startedAt.split('T')[0]

    const units: Array<[string, number | null | undefined]> = [
      ['input_tokens', c.inputTokens],
      ['output_tokens', c.outputTokens],
      ['cache_read_tokens', c.cacheReadTokens],
      ['cache_write_tokens', c.cacheWriteTokens],
    ]

    let cost = 0
    let anyUnits = false
    let complete = true
    for (const [unitType, n] of units) {
      if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) continue
      anyUnits = true
      const usd = await priceFor(provider, model, unitType, onDate)
      if (usd === null) { complete = false; break }
      cost += n * usd
    }

    const priced = anyUnits && complete
    if (anyUnits && !complete) unpriced++

    const provenance = routeProvenanceColumns(c)

    rows.push({
      call_id: c.callId,
      product_slug: c.productSlug.trim().toLowerCase(),
      environment: c.environment ?? null,
      provider,
      model_requested: c.modelRequested ?? null,
      model_used: c.modelUsed ?? null,
      operation: c.operation,
      operation_version: c.operationVersion ?? null,
      started_at: startedAt,
      latency_ms: c.latencyMs ?? null,
      status: c.status,
      error_class: c.errorClass ?? null,
      attempt: c.attempt ?? 1,
      root_call_id: c.rootCallId ?? null,
      fallback_from: c.fallbackFrom ?? null,
      input_tokens: c.inputTokens ?? null,
      output_tokens: c.outputTokens ?? null,
      cache_read_tokens: c.cacheReadTokens ?? null,
      cache_write_tokens: c.cacheWriteTokens ?? null,
      cost_usd: priced ? cost : null,
      priced,
      structured_valid: c.structuredValid ?? null,
      schema_name: c.schemaName ?? null,
      refusal_class: c.refusalClass ?? null,
      tools_offered: c.toolsOffered ?? null,
      tools_called: c.toolsCalled ?? null,
      tools_wellformed: c.toolsWellformed ?? null,
      session_id: c.sessionId ?? null,
      request_id: c.requestId ?? null,
      user_ref: c.userRef ?? null,
      route_decision_id: provenance.route_decision_id,
      policy_version: provenance.policy_version,
      evidence_version: provenance.evidence_version,
      metadata: c.metadata ?? {},
    })
  }

  // Upsert: a retried delivery of the same call must not fail the whole batch.
  const { error } = await db.from('ai_calls').upsert(rows as never, { onConflict: 'call_id' })
  if (error) {
    console.error('[ops/usage] recordCalls insert error:', error)
    return { inserted: 0, unpriced }
  }
  return { inserted: rows.length, unpriced }
}

// ── Analytics (dashboard) ────────────────────────────────────────────────────────────────────

export interface UsageFilter {
  from?: string // ISO date (inclusive)
  to?: string // ISO date (inclusive)
  productSlug?: string
  provider?: string
  api?: string
}

export interface UsageRollupRow {
  key: string
  cost_usd: number
  units: number
  events: number
}

export interface UsageAnalytics {
  totalCostUsd: number
  totalEvents: number
  unpricedEvents: number
  byProduct: UsageRollupRow[]
  byApi: UsageRollupRow[]
  daily: Array<{ day: string; cost_usd: number }>
}

interface RawUsageRow {
  product_slug: string
  provider: string
  model: string | null
  api: string | null
  units: number | null
  cost_usd: number | null
  priced: boolean
  occurred_at: string
}

export interface UsageFilterOptions {
  products: string[]
  providers: string[]
  apis: string[]
}

/**
 * Distinct product / provider / API values present in the data, for populating the dashboard's
 * filter dropdowns. Scanned over all usage so the options reflect everything ever metered, not
 * just the currently-filtered window.
 */
export async function getUsageFilterOptions(db: SupabaseClient): Promise<UsageFilterOptions> {
  const { data, error } = await db
    .from('usage_events')
    .select('product_slug, provider, api')
    .returns<Array<{ product_slug: string; provider: string; api: string | null }>>()
  if (error) {
    console.error('[ops/usage] getUsageFilterOptions error:', error)
    return { products: [], providers: [], apis: [] }
  }
  const products = new Set<string>()
  const providers = new Set<string>()
  const apis = new Set<string>()
  for (const r of data ?? []) {
    if (r.product_slug) products.add(r.product_slug)
    if (r.provider) providers.add(r.provider)
    if (r.api) apis.add(r.api)
  }
  const sorted = (s: Set<string>) => Array.from(s).sort((a, b) => a.localeCompare(b))
  return { products: sorted(products), providers: sorted(providers), apis: sorted(apis) }
}

/**
 * Fetch usage in a window and aggregate it for the dashboard — totals, by-product, by-API, and a
 * daily time-series. Filtering (product / provider / API / date range) is applied in the query so
 * the operator can narrow spend to a single product or API. Aggregation is done in TS rather than
 * in SQL so the same filtered fetch feeds every chart in one round trip.
 */
export async function getUsageAnalytics(
  db: SupabaseClient,
  filter: UsageFilter = {},
): Promise<UsageAnalytics> {
  let query = db
    .from('usage_events')
    .select('product_slug, provider, model, api, units, cost_usd, priced, occurred_at')

  if (filter.from) query = query.gte('occurred_at', filter.from)
  if (filter.to) query = query.lte('occurred_at', `${filter.to}T23:59:59.999Z`)
  if (filter.productSlug) query = query.eq('product_slug', filter.productSlug.trim().toLowerCase())
  if (filter.provider) query = query.eq('provider', filter.provider.trim().toLowerCase())
  if (filter.api) query = query.eq('api', filter.api)

  const { data, error } = await query.returns<RawUsageRow[]>()
  if (error) {
    console.error('[ops/usage] getUsageAnalytics error:', error)
    return { totalCostUsd: 0, totalEvents: 0, unpricedEvents: 0, byProduct: [], byApi: [], daily: [] }
  }

  const rows = data ?? []
  const byProduct = new Map<string, UsageRollupRow>()
  const byApi = new Map<string, UsageRollupRow>()
  const byDay = new Map<string, number>()
  let totalCostUsd = 0
  let unpricedEvents = 0

  for (const r of rows) {
    const cost = Number(r.cost_usd ?? 0)
    const units = Number(r.units ?? 0)
    totalCostUsd += cost
    if (!r.priced) unpricedEvents++

    const pKey = r.product_slug
    const p = byProduct.get(pKey) ?? { key: pKey, cost_usd: 0, units: 0, events: 0 }
    p.cost_usd += cost
    p.units += units
    p.events += 1
    byProduct.set(pKey, p)

    const aKey = [r.provider, r.model, r.api].filter(Boolean).join(' · ') || r.provider
    const a = byApi.get(aKey) ?? { key: aKey, cost_usd: 0, units: 0, events: 0 }
    a.cost_usd += cost
    a.units += units
    a.events += 1
    byApi.set(aKey, a)

    const day = r.occurred_at.split('T')[0]
    byDay.set(day, (byDay.get(day) ?? 0) + cost)
  }

  const round = (rollup: UsageRollupRow[]) =>
    rollup
      .map((r) => ({ ...r, cost_usd: Number(r.cost_usd.toFixed(4)) }))
      .sort((a, b) => b.cost_usd - a.cost_usd)

  return {
    totalCostUsd: Number(totalCostUsd.toFixed(4)),
    totalEvents: rows.length,
    unpricedEvents,
    byProduct: round(Array.from(byProduct.values())),
    byApi: round(Array.from(byApi.values())),
    daily: Array.from(byDay.entries())
      .map(([day, cost_usd]) => ({ day, cost_usd: Number(cost_usd.toFixed(4)) }))
      .sort((a, b) => a.day.localeCompare(b.day)),
  }
}

// ── Model-route usage (model-router Slice 3b) ────────────────────────────────────────────────

export interface ModelRouteFilter {
  from?: string // ISO date (inclusive)
  to?: string // ISO date (inclusive)
  productSlug?: string
  provider?: string
  model?: string
  operation?: string
}

export interface ModelRouteUsageRow {
  product_slug: string
  operation: string
  provider: string
  model: string
  policy_version: string | null
  evidence_version: string | null
  calibrated: boolean
  calls: number
  input_tokens: number
  output_tokens: number
  cache_read_tokens: number
  cache_write_tokens: number
  total_tokens: number
  cost_usd: number
  unpriced_calls: number
  latency_avg_ms: number | null
  latency_p95_ms: number | null
  error_calls: number
  invalid_structured_calls: number
  fallback_or_retry_calls: number
  first_call_at: string
  last_call_at: string
}

export interface UnpricedGapRow {
  provider: string
  model: string
  calls: number
  unpriced_calls: number
  products: string[]
}

export interface ModelRouteTotals {
  calls: number
  input_tokens: number
  output_tokens: number
  cache_read_tokens: number
  cache_write_tokens: number
  total_tokens: number
  cost_usd: number
  unpriced_calls: number
  error_calls: number
  invalid_structured_calls: number
  fallback_or_retry_calls: number
}

export interface ModelRouteAnalytics {
  totals: ModelRouteTotals
  rows: ModelRouteUsageRow[]
  unpricedGaps: UnpricedGapRow[]
}

export interface ModelRouteFilterOptions {
  products: string[]
  providers: string[]
  models: string[]
  operations: string[]
}

export interface ModelRouteCallRow {
  call_id?: string
  product_slug: string
  operation: string
  provider: string
  model_requested: string | null
  model_used: string | null
  route_decision_id?: string | null
  policy_version?: string | null
  evidence_version?: string | null
  metadata?: Record<string, unknown> | null
  started_at: string
  latency_ms: number | null
  status: string
  attempt: number | null
  input_tokens: number | null
  output_tokens: number | null
  cache_read_tokens: number | null
  cache_write_tokens: number | null
  cost_usd: number | string | null
  priced: boolean
  structured_valid: boolean | null
}

export interface RouteDecisionProvenance {
  calibrated: boolean
  policyVersion: string | null
  evidenceVersion: string | null
}

const MODEL_ROUTE_PAGE_SIZE = 1000
// Bound one dashboard request: 50 pages = 50k calls in a window. Log if the cap is hit.
const MODEL_ROUTE_MAX_PAGES = 50
const UNKNOWN_MODEL = '(unknown)'

function modelForCall(call: ModelRouteCallRow): string {
  return (call.model_used ?? call.model_requested ?? '').trim() || UNKNOWN_MODEL
}

/** Linear-interpolated percentile, matching Postgres percentile_cont. */
export function percentileCont(values: number[], fraction: number): number | null {
  const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b)
  if (sorted.length === 0) return null
  if (sorted.length === 1) return sorted[0]!
  const rank = fraction * (sorted.length - 1)
  const lower = Math.floor(rank)
  const upper = Math.ceil(rank)
  if (lower === upper) return sorted[lower]!
  return sorted[lower]! + (sorted[upper]! - sorted[lower]!) * (rank - lower)
}

function emptyModelRouteTotals(): ModelRouteTotals {
  return {
    calls: 0,
    input_tokens: 0,
    output_tokens: 0,
    cache_read_tokens: 0,
    cache_write_tokens: 0,
    total_tokens: 0,
    cost_usd: 0,
    unpriced_calls: 0,
    error_calls: 0,
    invalid_structured_calls: 0,
    fallback_or_retry_calls: 0,
  }
}

interface RouteAccumulator {
  product_slug: string
  operation: string
  provider: string
  model: string
  policy_version: string | null
  evidence_version: string | null
  calibrated: boolean
  calls: number
  input_tokens: number
  output_tokens: number
  cache_read_tokens: number
  cache_write_tokens: number
  cost_usd: number
  unpriced_calls: number
  latencies: number[]
  error_calls: number
  invalid_structured_calls: number
  fallback_or_retry_calls: number
  first_call_at: string
  first_at_ms: number
  last_call_at: string
  last_at_ms: number
}

/**
 * Pure aggregation for the Cost Dashboard's model-route section. Mirrors v_model_route_costs
 * (same grouping dimensions and metrics, plus the exact date-range / model filters the view
 * cannot express) and resolves provenance with the same precedence as the view:
 * ai_calls column -> metadata mirror -> joined model_route_decisions row.
 */
export function aggregateModelRouteUsage(
  calls: ModelRouteCallRow[],
  decisions: Map<string, RouteDecisionProvenance> | Record<string, RouteDecisionProvenance> = {},
): ModelRouteAnalytics {
  const lookupDecision = (id: string): RouteDecisionProvenance | undefined =>
    decisions instanceof Map ? decisions.get(id) : decisions[id]

  const groups = new Map<string, RouteAccumulator>()

  for (const call of calls) {
    const meta = call.metadata ?? {}
    const decisionId =
      normaliseRouteDecisionId(call.route_decision_id) ?? normaliseRouteDecisionId(meta.routeDecisionId)
    const decision = decisionId ? lookupDecision(decisionId) : undefined

    const model = modelForCall(call)
    const policyVersion =
      normaliseProvenanceVersion(call.policy_version) ??
      normaliseProvenanceVersion(meta.policyVersion) ??
      normaliseProvenanceVersion(decision?.policyVersion)
    const evidenceVersion =
      normaliseProvenanceVersion(call.evidence_version) ??
      normaliseProvenanceVersion(meta.evidenceVersion) ??
      normaliseProvenanceVersion(decision?.evidenceVersion)
    const calibrated = decision?.calibrated ?? false

    const key = [
      call.product_slug,
      call.operation,
      call.provider,
      model,
      policyVersion ?? '',
      evidenceVersion ?? '',
      calibrated ? '1' : '0',
    ].join('\u0000')

    const startedMs = Date.parse(call.started_at)
    let group = groups.get(key)
    if (!group) {
      group = {
        product_slug: call.product_slug,
        operation: call.operation,
        provider: call.provider,
        model,
        policy_version: policyVersion,
        evidence_version: evidenceVersion,
        calibrated,
        calls: 0,
        input_tokens: 0,
        output_tokens: 0,
        cache_read_tokens: 0,
        cache_write_tokens: 0,
        cost_usd: 0,
        unpriced_calls: 0,
        latencies: [],
        error_calls: 0,
        invalid_structured_calls: 0,
        fallback_or_retry_calls: 0,
        first_call_at: call.started_at,
        first_at_ms: startedMs,
        last_call_at: call.started_at,
        last_at_ms: startedMs,
      }
      groups.set(key, group)
    }

    group.calls += 1
    group.input_tokens += Number(call.input_tokens ?? 0)
    group.output_tokens += Number(call.output_tokens ?? 0)
    group.cache_read_tokens += Number(call.cache_read_tokens ?? 0)
    group.cache_write_tokens += Number(call.cache_write_tokens ?? 0)
    if (call.priced) group.cost_usd += Number(call.cost_usd ?? 0)
    else group.unpriced_calls += 1
    if (typeof call.latency_ms === 'number' && Number.isFinite(call.latency_ms)) group.latencies.push(call.latency_ms)
    if (call.status !== 'ok') group.error_calls += 1
    if (call.structured_valid === false) group.invalid_structured_calls += 1
    if ((call.attempt ?? 1) > 1) group.fallback_or_retry_calls += 1
    if (Number.isFinite(startedMs)) {
      if (startedMs < group.first_at_ms) {
        group.first_at_ms = startedMs
        group.first_call_at = call.started_at
      }
      if (startedMs > group.last_at_ms) {
        group.last_at_ms = startedMs
        group.last_call_at = call.started_at
      }
    }
  }

  const rows: ModelRouteUsageRow[] = Array.from(groups.values()).map((group) => {
    const latencyAvg =
      group.latencies.length > 0
        ? Math.round(group.latencies.reduce((sum, value) => sum + value, 0) / group.latencies.length)
        : null
    const p95 = percentileCont(group.latencies, 0.95)
    return {
      product_slug: group.product_slug,
      operation: group.operation,
      provider: group.provider,
      model: group.model,
      policy_version: group.policy_version,
      evidence_version: group.evidence_version,
      calibrated: group.calibrated,
      calls: group.calls,
      input_tokens: group.input_tokens,
      output_tokens: group.output_tokens,
      cache_read_tokens: group.cache_read_tokens,
      cache_write_tokens: group.cache_write_tokens,
      total_tokens: group.input_tokens + group.output_tokens,
      cost_usd: Number(group.cost_usd.toFixed(6)),
      unpriced_calls: group.unpriced_calls,
      latency_avg_ms: latencyAvg,
      latency_p95_ms: p95 === null ? null : Number(p95.toFixed(1)),
      error_calls: group.error_calls,
      invalid_structured_calls: group.invalid_structured_calls,
      fallback_or_retry_calls: group.fallback_or_retry_calls,
      first_call_at: group.first_call_at,
      last_call_at: group.last_call_at,
    }
  })

  rows.sort(
    (a, b) =>
      b.cost_usd - a.cost_usd ||
      b.calls - a.calls ||
      a.product_slug.localeCompare(b.product_slug) ||
      a.operation.localeCompare(b.operation) ||
      a.model.localeCompare(b.model),
  )

  const totals = emptyModelRouteTotals()
  for (const row of rows) {
    totals.calls += row.calls
    totals.input_tokens += row.input_tokens
    totals.output_tokens += row.output_tokens
    totals.cache_read_tokens += row.cache_read_tokens
    totals.cache_write_tokens += row.cache_write_tokens
    totals.total_tokens += row.total_tokens
    totals.cost_usd += row.cost_usd
    totals.unpriced_calls += row.unpriced_calls
    totals.error_calls += row.error_calls
    totals.invalid_structured_calls += row.invalid_structured_calls
    totals.fallback_or_retry_calls += row.fallback_or_retry_calls
  }
  totals.cost_usd = Number(totals.cost_usd.toFixed(6))

  // The silent-$0 guard: models with calls that had no price row. Grouped across products so the
  // operator sees "add a price for provider/model" rather than one row per product.
  const gaps = new Map<string, { provider: string; model: string; calls: number; unpriced_calls: number; products: Set<string> }>()
  for (const row of rows) {
    if (row.unpriced_calls <= 0) continue
    const key = `${row.provider}\u0000${row.model}`
    const gap = gaps.get(key) ?? {
      provider: row.provider,
      model: row.model,
      calls: 0,
      unpriced_calls: 0,
      products: new Set<string>(),
    }
    gap.calls += row.calls
    gap.unpriced_calls += row.unpriced_calls
    gap.products.add(row.product_slug)
    gaps.set(key, gap)
  }
  const unpricedGaps: UnpricedGapRow[] = Array.from(gaps.values())
    .map((gap) => ({
      provider: gap.provider,
      model: gap.model,
      calls: gap.calls,
      unpriced_calls: gap.unpriced_calls,
      products: Array.from(gap.products).sort((a, b) => a.localeCompare(b)),
    }))
    .sort((a, b) => b.unpriced_calls - a.unpriced_calls || a.model.localeCompare(b.model))

  return { totals, rows, unpricedGaps }
}

async function loadDecisionProvenance(
  db: SupabaseClient,
  calls: ModelRouteCallRow[],
): Promise<Map<string, RouteDecisionProvenance>> {
  const ids = new Set<string>()
  for (const call of calls) {
    const id =
      normaliseRouteDecisionId(call.route_decision_id) ??
      normaliseRouteDecisionId(call.metadata?.routeDecisionId)
    if (id) ids.add(id)
  }
  const map = new Map<string, RouteDecisionProvenance>()
  const list = Array.from(ids)
  for (let i = 0; i < list.length; i += 200) {
    const chunk = list.slice(i, i + 200)
    const { data, error } = await db
      .from('model_route_decisions')
      .select('decision_id, calibrated, policy_version, evidence_version')
      .in('decision_id', chunk)
      .returns<
        Array<{
          decision_id: string
          calibrated: boolean | null
          policy_version: string | null
          evidence_version: string | null
        }>
      >()
    if (error) {
      console.error('[ops/usage] loadDecisionProvenance error:', error)
      continue
    }
    for (const row of data ?? []) {
      map.set(row.decision_id.toLowerCase(), {
        calibrated: Boolean(row.calibrated),
        policyVersion: row.policy_version,
        evidenceVersion: row.evidence_version,
      })
    }
  }
  return map
}

/**
 * Model-route usage analytics for the Cost Dashboard: token burn, API calls, cost and reliability
 * grouped by product / operation / provider / model / policy_version / evidence_version /
 * calibrated. Aggregated in TS over the window's ai_calls rows (same approach as
 * getUsageAnalytics) so date-range, model and operation filters are exact and p95 is computed over
 * the filtered calls; the SQL rollup v_model_route_costs stays the ad-hoc all-time read model.
 */
export async function getModelRouteAnalytics(
  db: SupabaseClient,
  filter: ModelRouteFilter = {},
): Promise<ModelRouteAnalytics> {
  const calls: ModelRouteCallRow[] = []
  for (let page = 0; page < MODEL_ROUTE_MAX_PAGES; page++) {
    let query = db
      .from('ai_calls')
      .select(
        'call_id, product_slug, operation, provider, model_requested, model_used, route_decision_id, policy_version, evidence_version, metadata, started_at, latency_ms, status, attempt, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, cost_usd, priced, structured_valid',
      )
    if (filter.from) query = query.gte('started_at', filter.from)
    if (filter.to) query = query.lte('started_at', `${filter.to}T23:59:59.999Z`)
    if (filter.productSlug) query = query.eq('product_slug', filter.productSlug.trim().toLowerCase())
    if (filter.provider) query = query.eq('provider', filter.provider.trim().toLowerCase())
    if (filter.operation) query = query.eq('operation', filter.operation)

    const { data, error } = await query
      .order('started_at', { ascending: false })
      .order('call_id', { ascending: false })
      .range(page * MODEL_ROUTE_PAGE_SIZE, page * MODEL_ROUTE_PAGE_SIZE + MODEL_ROUTE_PAGE_SIZE - 1)
      .returns<ModelRouteCallRow[]>()
    if (error) {
      console.error('[ops/usage] getModelRouteAnalytics error:', error)
      return aggregateModelRouteUsage([])
    }
    const batch = data ?? []
    calls.push(...batch)
    if (batch.length < MODEL_ROUTE_PAGE_SIZE) break
    if (page === MODEL_ROUTE_MAX_PAGES - 1) {
      console.warn('[ops/usage] getModelRouteAnalytics hit the page cap — results may be truncated')
    }
  }

  const wantedModel = filter.model?.trim()
  const filtered = wantedModel ? calls.filter((call) => modelForCall(call) === wantedModel) : calls
  const decisions = await loadDecisionProvenance(db, filtered)
  return aggregateModelRouteUsage(filtered, decisions)
}

/** Distinct product / provider / model / operation values for the model-route filter dropdowns. */
export async function getModelRouteFilterOptions(db: SupabaseClient): Promise<ModelRouteFilterOptions> {
  const { data, error } = await db
    .from('v_model_route_costs')
    .select('product_slug, provider, operation, model')
    .returns<
      Array<{
        product_slug: string | null
        provider: string | null
        operation: string | null
        model: string | null
      }>
    >()
  if (error) {
    console.error('[ops/usage] getModelRouteFilterOptions error:', error)
    return { products: [], providers: [], models: [], operations: [] }
  }
  const products = new Set<string>()
  const providers = new Set<string>()
  const models = new Set<string>()
  const operations = new Set<string>()
  for (const row of data ?? []) {
    if (row.product_slug) products.add(row.product_slug)
    if (row.provider) providers.add(row.provider)
    if (row.model) models.add(row.model)
    if (row.operation) operations.add(row.operation)
  }
  const sorted = (set: Set<string>) => Array.from(set).sort((a, b) => a.localeCompare(b))
  return {
    products: sorted(products),
    providers: sorted(providers),
    models: sorted(models),
    operations: sorted(operations),
  }
}
