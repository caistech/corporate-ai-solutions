import { describe, expect, it } from 'vitest'
import {
  aggregateModelRouteUsage,
  normaliseProvenanceVersion,
  normaliseRouteDecisionId,
  percentileCont,
  routeProvenanceColumns,
  type ModelRouteCallRow,
  type RouteDecisionProvenance,
} from '../usage'

const DECISION_ID = '11111111-1111-4111-8111-111111111111'
const OTHER_DECISION_ID = '22222222-2222-4222-8222-222222222222'

function callRow(overrides: Partial<ModelRouteCallRow> = {}): ModelRouteCallRow {
  return {
    call_id: '33333333-3333-4333-8333-333333333333',
    product_slug: 'orchestrator',
    operation: 'orchestrator.plan',
    provider: 'anthropic',
    model_requested: 'claude-sonnet-4-6',
    model_used: 'claude-sonnet-4-6',
    route_decision_id: null,
    policy_version: '2026-12-21.4+orchestrator',
    evidence_version: null,
    metadata: {},
    started_at: '2026-12-26T06:37:00.000Z',
    latency_ms: 2000,
    status: 'ok',
    attempt: 1,
    input_tokens: 100,
    output_tokens: 50,
    cache_read_tokens: 10,
    cache_write_tokens: 5,
    cost_usd: 0.014538,
    priced: true,
    structured_valid: true,
    ...overrides,
  }
}

describe('aggregateModelRouteUsage', () => {
  it('groups by product, operation, provider, model and provenance; sums tokens/cost and reliability', () => {
    const rows = [
      callRow(),
      callRow({
        call_id: '44444444-4444-4444-8444-444444444444',
        started_at: '2026-12-26T06:38:00.000Z',
        latency_ms: 4000,
        status: 'error',
        attempt: 2,
        input_tokens: 200,
        output_tokens: 100,
        cache_read_tokens: 0,
        cache_write_tokens: 0,
        cost_usd: null,
        priced: false,
        structured_valid: false,
      }),
    ]

    const result = aggregateModelRouteUsage(rows)
    expect(result.rows).toHaveLength(1)
    const row = result.rows[0]!
    expect(row).toMatchObject({
      product_slug: 'orchestrator',
      operation: 'orchestrator.plan',
      provider: 'anthropic',
      model: 'claude-sonnet-4-6',
      policy_version: '2026-12-21.4+orchestrator',
      evidence_version: null,
      calibrated: false,
      calls: 2,
      input_tokens: 300,
      output_tokens: 150,
      cache_read_tokens: 10,
      cache_write_tokens: 5,
      total_tokens: 450,
      cost_usd: 0.014538,
      unpriced_calls: 1,
      latency_avg_ms: 3000,
      latency_p95_ms: 3900,
      error_calls: 1,
      invalid_structured_calls: 1,
      fallback_or_retry_calls: 1,
      first_call_at: '2026-12-26T06:37:00.000Z',
      last_call_at: '2026-12-26T06:38:00.000Z',
    })
    expect(result.totals).toMatchObject({
      calls: 2,
      total_tokens: 450,
      cost_usd: 0.014538,
      unpriced_calls: 1,
      error_calls: 1,
      invalid_structured_calls: 1,
      fallback_or_retry_calls: 1,
    })
    expect(result.unpricedGaps).toEqual([
      {
        provider: 'anthropic',
        model: 'claude-sonnet-4-6',
        calls: 2,
        unpriced_calls: 1,
        products: ['orchestrator'],
      },
    ])
  })

  it('resolves provenance column -> metadata mirror -> joined decision row', () => {
    const decisions: Record<string, RouteDecisionProvenance> = {
      [DECISION_ID]: { calibrated: true, policyVersion: 'decision-policy', evidenceVersion: 'ev-1' },
      [OTHER_DECISION_ID]: { calibrated: false, policyVersion: 'decision-policy-2', evidenceVersion: null },
    }
    const rows = [
      // column wins over metadata and decision
      callRow({
        policy_version: 'col-policy',
        metadata: { policyVersion: 'meta-policy' },
        route_decision_id: DECISION_ID,
        started_at: '2026-12-26T06:37:00.000Z',
      }),
      // column empty -> metadata mirror
      callRow({
        policy_version: null,
        evidence_version: '   ',
        metadata: { policyVersion: ' meta-policy ', evidenceVersion: 'meta-evidence' },
        started_at: '2026-12-26T06:38:00.000Z',
      }),
      // no column + no metadata -> joined decision row (and calibrated from it)
      callRow({
        policy_version: null,
        evidence_version: null,
        metadata: { routeDecisionId: DECISION_ID },
        started_at: '2026-12-26T06:39:00.000Z',
      }),
      // non-UUID decision ids are ignored; falls back to unknown provenance
      callRow({
        policy_version: null,
        evidence_version: null,
        metadata: { routeDecisionId: 'not-a-uuid' },
        started_at: '2026-12-26T06:40:00.000Z',
      }),
    ]

    const result = aggregateModelRouteUsage(rows, decisions)
    const byPolicy = new Map(result.rows.map((row) => [row.policy_version, row]))
    expect(byPolicy.get('col-policy')).toMatchObject({ calls: 1, calibrated: true, evidence_version: 'ev-1' })
    expect(byPolicy.get('meta-policy')).toMatchObject({ calls: 1, calibrated: false, evidence_version: 'meta-evidence' })
    expect(byPolicy.get('decision-policy')).toMatchObject({ calls: 1, calibrated: true, evidence_version: 'ev-1' })
    expect(byPolicy.get(null)).toMatchObject({ calls: 1, calibrated: false, evidence_version: null })
  })

  it('falls back to the requested model when the served model is null and groups unknown models together', () => {
    const result = aggregateModelRouteUsage([
      callRow({ model_used: null, model_requested: 'gpt-4.1-mini' }),
      callRow({ model_used: null, model_requested: null, cost_usd: 0.001, latency_ms: 500 }),
    ])
    expect(result.rows.map((row) => row.model).sort()).toEqual(['(unknown)', 'gpt-4.1-mini'])
    expect(result.rows.find((row) => row.model === '(unknown)')?.latency_p95_ms).toBe(500)
  })

  it('returns empty analytics for no calls', () => {
    expect(aggregateModelRouteUsage([])).toEqual({
      totals: {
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
      },
      rows: [],
      unpricedGaps: [],
    })
  })

  it('aggregates unpriced gaps across products by provider + model', () => {
    const result = aggregateModelRouteUsage([
      callRow({ product_slug: 'kira', cost_usd: null, priced: false }),
      callRow({ product_slug: 'orchestrator', cost_usd: null, priced: false }),
      callRow({ product_slug: 'orchestrator' }),
    ])
    expect(result.unpricedGaps).toEqual([
      {
        provider: 'anthropic',
        model: 'claude-sonnet-4-6',
        calls: 3,
        unpriced_calls: 2,
        products: ['kira', 'orchestrator'],
      },
    ])
  })
})

describe('percentileCont', () => {
  it('interpolates linearly like Postgres percentile_cont', () => {
    expect(percentileCont([], 0.95)).toBeNull()
    expect(percentileCont([42], 0.95)).toBe(42)
    expect(percentileCont([1, 2, 3, 4, 5], 0.95)).toBeCloseTo(4.8)
    expect(percentileCont([5, 1, 3], 0.5)).toBe(3)
  })
})

describe('route provenance normalisation', () => {
  it('accepts only UUID decision ids, lower-cased and trimmed', () => {
    expect(normaliseRouteDecisionId(` ${DECISION_ID.toUpperCase()} `)).toBe(DECISION_ID)
    expect(normaliseRouteDecisionId('not-a-uuid')).toBeNull()
    expect(normaliseRouteDecisionId(null)).toBeNull()
  })

  it('normalises version strings to trimmed non-empty values', () => {
    expect(normaliseProvenanceVersion('  2026-12-21.4+orchestrator ')).toBe('2026-12-21.4+orchestrator')
    expect(normaliseProvenanceVersion('   ')).toBeNull()
    expect(normaliseProvenanceVersion(123)).toBeNull()
  })

  it('prefers top-level fields and falls back to the metadata mirror', () => {
    expect(
      routeProvenanceColumns({
        routeDecisionId: DECISION_ID,
        policyVersion: 'top-policy',
        evidenceVersion: 'top-evidence',
        metadata: { routeDecisionId: OTHER_DECISION_ID, policyVersion: 'meta-policy', evidenceVersion: 'meta-evidence' },
      }),
    ).toEqual({
      route_decision_id: DECISION_ID,
      policy_version: 'top-policy',
      evidence_version: 'top-evidence',
    })

    expect(
      routeProvenanceColumns({
        metadata: { routeDecisionId: OTHER_DECISION_ID, policyVersion: 'meta-policy', evidenceVersion: 'meta-evidence' },
      }),
    ).toEqual({
      route_decision_id: OTHER_DECISION_ID,
      policy_version: 'meta-policy',
      evidence_version: 'meta-evidence',
    })

    expect(routeProvenanceColumns({ routeDecisionId: 'bad', metadata: { routeDecisionId: 'also-bad' } })).toEqual({
      route_decision_id: null,
      policy_version: null,
      evidence_version: null,
    })
  })
})
