'use client'

/**
 * Model Route Usage — the model-router half of the Cost Dashboard (Slice 3b).
 *
 * Renders token burn, API calls, cost and reliability for every model-routed AI call, grouped by
 * product / operation / provider / model / policy_version / evidence_version / calibrated — the
 * same dimensions and metrics as the v_model_route_costs read model, with date-range and route
 * filters that the SQL view cannot express. On any filter change it re-hits
 * GET /api/admin/ops/model-routes and re-renders.
 *
 * Unpriced calls are surfaced prominently on purpose: an unpriced model is stored with cost_usd
 * null and sums to $0, which is indistinguishable from "this route costs nothing" until someone
 * looks. The panel names every model with unpriced calls so the gap is closed in model_prices.
 */
import { useEffect, useRef, useState } from 'react'
import type { ModelRouteAnalytics, ModelRouteFilterOptions } from '@/lib/ops/usage'

interface Filters {
  from: string
  to: string
  productSlug: string
  provider: string
  model: string
  operation: string
}

function fmtUsd(n: number): string {
  const abs = Math.abs(n)
  const digits = abs > 0 && abs < 0.0001 ? 6 : abs > 0 && abs < 0.01 ? 4 : 2
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n)
}

function fmtInt(n: number): string {
  return new Intl.NumberFormat('en-US').format(n)
}

function fmtCompact(n: number): string {
  if (n < 1000) return fmtInt(n)
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
}

function fmtMs(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '—'
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)}s`
  return `${Math.round(ms)}ms`
}

export function ModelRouteUsage({
  initial,
  options,
  defaultFrom,
  defaultTo,
}: {
  initial: ModelRouteAnalytics
  options: ModelRouteFilterOptions
  defaultFrom: string
  defaultTo: string
}) {
  const [filters, setFilters] = useState<Filters>({
    from: defaultFrom,
    to: defaultTo,
    productSlug: '',
    provider: '',
    model: '',
    operation: '',
  })
  const [data, setData] = useState<ModelRouteAnalytics>(initial)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const firstRender = useRef(true)

  useEffect(() => {
    // Skip the initial render — the server already provided `initial` for the default window.
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const controller = new AbortController()
    const run = async () => {
      setLoading(true)
      setError(null)
      try {
        const qs = new URLSearchParams()
        if (filters.from) qs.set('from', filters.from)
        if (filters.to) qs.set('to', filters.to)
        if (filters.productSlug) qs.set('productSlug', filters.productSlug)
        if (filters.provider) qs.set('provider', filters.provider)
        if (filters.model) qs.set('model', filters.model)
        if (filters.operation) qs.set('operation', filters.operation)
        const res = await fetch(`/api/admin/ops/model-routes?${qs.toString()}`, {
          credentials: 'include',
          signal: controller.signal,
        })
        const body = await res.json()
        if (!res.ok) throw new Error(body.error || 'Failed to load model route usage')
        setData(body.analytics as ModelRouteAnalytics)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Failed to load model route usage')
      } finally {
        setLoading(false)
      }
    }
    run()
    return () => controller.abort()
  }, [filters])

  function set<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  function reset() {
    setFilters({
      from: defaultFrom,
      to: defaultTo,
      productSlug: '',
      provider: '',
      model: '',
      operation: '',
    })
  }

  const hasData = data.totals.calls > 0
  const controlClass =
    'min-h-[44px] w-full rounded border border-gray-600 bg-gray-900 px-2 py-2 text-base text-white focus:border-accent focus:outline-none'
  const labelClass = 'flex flex-col gap-1 text-sm text-gray-300'

  return (
    <div className="mt-10 border-t border-gray-800 pt-8">
      <div>
        <h2 className="text-lg font-semibold text-white">Model Route Usage</h2>
        <p className="mt-1 max-w-prose text-sm text-gray-400">
          Token burn, API calls, cost and reliability for every model-routed AI call, grouped by
          product, operation, provider, model and the route policy that chose it. Filter to one
          route or window to see what a route change or promotion did. Unpriced calls are flagged
          separately because they read as $0 until a price exists in model_prices.
        </p>
      </div>

      {/* Unpriced-gap guard — the silent-$0 failure, shown before anything else. */}
      {data.unpricedGaps.length > 0 && (
        <div className="mt-4 rounded-lg border border-amber-600/60 bg-amber-900/20 p-4 text-amber-100">
          <h3 className="text-base font-semibold">
            {data.unpricedGaps.length} model{data.unpricedGaps.length > 1 ? 's have' : ' has'} unpriced calls
          </h3>
          <p className="mt-1 text-sm text-amber-200/90">
            These calls have no price row in model_prices, so their cost reads as $0. Add the price
            (and run scripts/verify-model-prices.mjs) before comparing routes on cost.
          </p>
          <ul className="mt-3 space-y-1 text-sm">
            {data.unpricedGaps.map((gap) => (
              <li key={`${gap.provider}:${gap.model}`} className="break-words">
                <span className="font-medium text-white">{gap.provider} · {gap.model}</span>
                {' — '}
                {fmtInt(gap.unpriced_calls)} unpriced of {fmtInt(gap.calls)} calls
                {gap.products.length > 0 ? ` (${gap.products.join(', ')})` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Filters */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className={labelClass}>
          From
          <input
            type="date"
            value={filters.from}
            onChange={(e) => set('from', e.target.value)}
            className={controlClass}
          />
        </label>
        <label className={labelClass}>
          To
          <input
            type="date"
            value={filters.to}
            onChange={(e) => set('to', e.target.value)}
            className={controlClass}
          />
        </label>
        <label className={labelClass}>
          Product
          <select
            value={filters.productSlug}
            onChange={(e) => set('productSlug', e.target.value)}
            className={controlClass}
          >
            <option value="">All products</option>
            {options.products.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Operation
          <select
            value={filters.operation}
            onChange={(e) => set('operation', e.target.value)}
            className={controlClass}
          >
            <option value="">All operations</option>
            {options.operations.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Provider
          <select
            value={filters.provider}
            onChange={(e) => set('provider', e.target.value)}
            className={controlClass}
          >
            <option value="">All providers</option>
            {options.providers.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Model
          <select
            value={filters.model}
            onChange={(e) => set('model', e.target.value)}
            className={controlClass}
          >
            <option value="">All models</option>
            {options.models.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="min-h-[44px] rounded-lg border border-gray-600 px-4 py-2 text-sm text-gray-200 hover:bg-gray-700"
        >
          Reset filters
        </button>
        {loading && <span className="text-sm text-gray-400">Loading…</span>}
        {error && <span className="text-sm text-rose-400">{error}</span>}
      </div>

      {/* Totals */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="API calls" value={fmtInt(data.totals.calls)} />
        <Stat
          label="Token burn"
          value={fmtCompact(data.totals.total_tokens)}
          subtext={`${fmtCompact(data.totals.input_tokens)} in · ${fmtCompact(data.totals.output_tokens)} out · ${fmtCompact(
            data.totals.cache_read_tokens + data.totals.cache_write_tokens,
          )} cache`}
        />
        <Stat label="Cost" value={fmtUsd(data.totals.cost_usd)} />
        <Stat
          label="Unpriced calls"
          value={fmtInt(data.totals.unpriced_calls)}
          subtext={data.totals.unpriced_calls > 0 ? 'add a price in model_prices' : 'all priced'}
          warn={data.totals.unpriced_calls > 0}
        />
      </div>

      {!hasData ? (
        <div className="mt-6 rounded-lg border border-gray-700 bg-gray-800/40 p-6 text-sm text-gray-300">
          <p className="font-medium text-white">No routed AI calls in this window yet.</p>
          <p className="mt-2 text-gray-400">
            Calls reported through @caistech/usage-meter with the model-router provenance land here
            once the products instrument their model call sites. Widen the date range if you expect
            data from an earlier period.
          </p>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-lg border border-gray-700">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="bg-gray-800/80 text-left text-xs uppercase tracking-wide text-gray-400">
              <tr>
                <th className="px-3 py-2 font-medium">Route</th>
                <th className="px-3 py-2 font-medium">Model</th>
                <th className="px-3 py-2 font-medium">Policy / evidence</th>
                <th className="px-3 py-2 text-right font-medium">Calls</th>
                <th className="px-3 py-2 text-right font-medium">Tokens (in / out / cache)</th>
                <th className="px-3 py-2 text-right font-medium">Cost</th>
                <th className="px-3 py-2 text-right font-medium">Unpriced</th>
                <th className="px-3 py-2 text-right font-medium">Latency avg / p95</th>
                <th className="px-3 py-2 text-right font-medium">Errors / invalid / retry</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => {
                const rowKey = [
                  row.product_slug,
                  row.operation,
                  row.provider,
                  row.model,
                  row.policy_version ?? '',
                  row.evidence_version ?? '',
                  row.calibrated ? '1' : '0',
                ].join('|')
                return (
                  <tr key={rowKey} className="border-t border-gray-800 align-top">
                    <td className="px-3 py-2">
                      <div className="font-medium text-white">{row.product_slug}</div>
                      <div className="text-gray-400">{row.operation}</div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="text-gray-200">{row.model}</div>
                      <div className="text-gray-500">{row.provider}</div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="text-gray-200">{row.policy_version ?? '—'}</div>
                      <div className="text-gray-500">
                        {row.evidence_version ? `evidence: ${row.evidence_version}` : 'no evidence snapshot'}
                        {row.calibrated ? ' · calibrated' : ''}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right text-white">{fmtInt(row.calls)}</td>
                    <td
                      className="px-3 py-2 text-right text-gray-200"
                      title={`input ${fmtInt(row.input_tokens)} · output ${fmtInt(row.output_tokens)} · cache read ${fmtInt(
                        row.cache_read_tokens,
                      )} · cache write ${fmtInt(row.cache_write_tokens)}`}
                    >
                      {fmtCompact(row.input_tokens)} / {fmtCompact(row.output_tokens)} /{' '}
                      {fmtCompact(row.cache_read_tokens + row.cache_write_tokens)}
                    </td>
                    <td className="px-3 py-2 text-right text-white">{fmtUsd(row.cost_usd)}</td>
                    <td
                      className={`px-3 py-2 text-right ${
                        row.unpriced_calls > 0 ? 'font-medium text-amber-400' : 'text-gray-400'
                      }`}
                    >
                      {row.unpriced_calls > 0 ? fmtInt(row.unpriced_calls) : '—'}
                    </td>
                    <td className="px-3 py-2 text-right text-gray-200">
                      {fmtMs(row.latency_avg_ms)} / {fmtMs(row.latency_p95_ms)}
                    </td>
                    <td className="px-3 py-2 text-right text-gray-200">
                      {fmtInt(row.error_calls)} / {fmtInt(row.invalid_structured_calls)} /{' '}
                      {fmtInt(row.fallback_or_retry_calls)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Stat({
  label,
  value,
  subtext,
  warn,
}: {
  label: string
  value: string
  subtext?: string
  warn?: boolean
}) {
  return (
    <div className="rounded-lg border border-gray-700 bg-gray-800/50 p-4">
      <div className="text-xs uppercase tracking-wide text-gray-400">{label}</div>
      <div className={`mt-1 text-3xl font-bold ${warn ? 'text-amber-400' : 'text-white'}`}>{value}</div>
      {subtext && (
        <div className={`mt-1 text-sm ${warn ? 'text-amber-300/80' : 'text-gray-500'}`}>{subtext}</div>
      )}
    </div>
  )
}
