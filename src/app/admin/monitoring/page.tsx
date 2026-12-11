import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { ExplanatoryHeader } from '@caistech/corporate-components'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Monitoring' }

interface TargetRow {
  slug: string
  url: string
  deploy_sha: string | null
  deployed_at: string | null
}

interface EventRow {
  slug: string
  ok: boolean
  http_status: number | null
  latency_ms: number | null
  checked_at: string
  symptom: string | null
}

interface SiteCard {
  slug: string
  url: string
  latest: EventRow | null
  samples: number
  uptimePct: number | null
  p50: number | null
  p95: number | null
  deploySha: string | null
  deployedAt: string | null
}

const WINDOW_MS = 24 * 60 * 60 * 1000

function serviceDb(): SupabaseClient {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

function percentile(sorted: number[], p: number): number | null {
  if (sorted.length === 0) return null
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
  return sorted[index]
}

function relativeTime(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (minutes < 1) return 'just now'
  if (minutes === 1) return '1 minute ago'
  if (minutes < 60) return `${minutes} minutes ago`
  const hours = Math.round(minutes / 60)
  return hours === 1 ? '1 hour ago' : `${hours} hours ago`
}

export default async function MonitoringPage() {
  const db = serviceDb()
  const since = new Date(Date.now() - WINDOW_MS).toISOString()

  const [{ data: targets, error: targetError }, { data: events, error: eventError }] = await Promise.all([
    db
      .from('site_probe_targets')
      .select('slug, url, deploy_sha, deployed_at')
      .eq('enabled', true)
      .order('slug', { ascending: true }),
    db
      .from('site_probe_events')
      .select('slug, ok, http_status, latency_ms, checked_at, symptom')
      .gte('checked_at', since)
      .order('checked_at', { ascending: false })
      .limit(5000),
  ])

  if (targetError) console.error('[monitoring] target read failed:', targetError.message)
  if (eventError) console.error('[monitoring] event read failed:', eventError.message)

  const bySlug = new Map<string, EventRow[]>()
  for (const event of (events ?? []) as EventRow[]) {
    const list = bySlug.get(event.slug) ?? []
    list.push(event)
    bySlug.set(event.slug, list)
  }

  const cards: SiteCard[] = ((targets ?? []) as TargetRow[]).map((target) => {
    const rows = bySlug.get(target.slug) ?? []
    const latest = rows[0] ?? null
    const latencies = rows
      .map((row) => row.latency_ms)
      .filter((value): value is number => typeof value === 'number')
      .sort((a, b) => a - b)
    const up = rows.filter((row) => row.ok).length
    return {
      slug: target.slug,
      url: target.url,
      latest,
      samples: rows.length,
      uptimePct: rows.length === 0 ? null : Math.round((up / rows.length) * 1000) / 10,
      p50: percentile(latencies, 50),
      p95: percentile(latencies, 95),
      deploySha: target.deploy_sha,
      deployedAt: target.deployed_at,
    }
  })

  const downNow = cards.filter((card) => card.latest && !card.latest.ok)
  const awaiting = cards.filter((card) => !card.latest)
  const medians = cards
    .map((card) => card.p50)
    .filter((value): value is number => typeof value === 'number')
    .sort((a, b) => a - b)
  const medianLatency = percentile(medians, 50)

  const statusBadge = (card: SiteCard) => {
    if (!card.latest) return { label: 'Awaiting first probe', className: 'bg-neutral-800 text-neutral-300' }
    if (card.latest.ok && card.latest.latency_ms !== null && card.latest.latency_ms > 3_000) {
      return { label: 'Slow', className: 'bg-amber-900/50 text-amber-300' }
    }
    if (card.latest.ok) return { label: 'Operational', className: 'bg-emerald-900/50 text-emerald-300' }
    return { label: `Down${card.latest.http_status ? ` · HTTP ${card.latest.http_status}` : ''}`, className: 'bg-rose-900/50 text-rose-300' }
  }

  return (
    <div className="mx-auto max-w-6xl p-6">
      <ExplanatoryHeader
        what="Site Monitoring"
        whatLong="Live availability, response time and error rate for every registered production site."
        todo="Nothing to do here unless a site is red. Sites are probed every ten minutes; this page reads the last 24 hours."
        matters="A deployment can be READY and a site still be down or slow. This is the outside-the-platform view: what a visitor actually gets."
      />

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Summary label="Sites monitored" value={String(cards.length)} />
        <Summary label="Down right now" value={String(downNow.length)} tone={downNow.length > 0 ? 'bad' : 'good'} />
        <Summary label="Median response" value={medianLatency === null ? '—' : `${medianLatency} ms`} />
        <Summary label="Awaiting first probe" value={String(awaiting.length)} />
      </div>

      {downNow.length > 0 ? (
        <div className="mt-6 rounded-lg border border-rose-600 bg-rose-900/30 p-4 text-rose-100">
          <p className="font-semibold">{downNow.length} site{downNow.length === 1 ? '' : 's'} failing</p>
          <p className="mt-1 text-sm">
            {downNow.map((card) => card.slug).join(', ')} — last symptom:{' '}
            {downNow[0].latest?.symptom ?? 'no detail recorded'}
          </p>
        </div>
      ) : null}

      {cards.length === 0 ? (
        <p className="mt-8 text-neutral-400">No probe targets registered. Seed `site_probe_targets` first.</p>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => {
            const badge = statusBadge(card)
            return (
              <div key={card.slug} className="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{card.slug}</p>
                    <a
                      href={card.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 block truncate text-xs text-neutral-400 underline"
                    >
                      {card.url}
                    </a>
                  </div>
                  <span className={`shrink-0 rounded px-2 py-1 text-xs font-medium ${badge.className}`}>
                    {badge.label}
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-neutral-500">p50</dt>
                    <dd className="text-white">{card.p50 === null ? '—' : `${card.p50} ms`}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-neutral-500">p95</dt>
                    <dd className="text-white">{card.p95 === null ? '—' : `${card.p95} ms`}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-neutral-500">24h uptime</dt>
                    <dd className="text-white">{card.uptimePct === null ? '—' : `${card.uptimePct}%`}</dd>
                  </div>
                </dl>

                <p className="mt-3 text-xs text-neutral-500">
                  {card.latest
                    ? `Checked ${relativeTime(card.latest.checked_at)} · ${card.samples} probe${card.samples === 1 ? '' : 's'} in 24h`
                    : 'No probe yet — the first run is within ten minutes of deploy.'}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  {card.deploySha
                    ? `Deployed ${card.deploySha.slice(0, 7)}${card.deployedAt ? ` · ${relativeTime(card.deployedAt)}` : ''}`
                    : 'Deployed build not tracked for this site'}
                </p>
              </div>
            )
          })}
        </div>
      )}

      <p className="mt-8 text-xs text-neutral-500">
        Probes are synthetic: reachability and HTTP status from outside the platform, every ten minutes.
        Real-user response (Core Web Vitals) is separate and only collected where Speed Insights is mounted.
      </p>
    </div>
  )
}

function Summary({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  const valueClass = tone === 'bad' ? 'text-rose-300' : tone === 'good' ? 'text-emerald-300' : 'text-white'
  return (
    <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
      <p className="text-xs uppercase tracking-wide text-neutral-500">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${valueClass}`}>{value}</p>
    </div>
  )
}
