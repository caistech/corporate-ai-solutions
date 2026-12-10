import Link from 'next/link'
import { COURSE_MODULES } from '@/lib/own-your-stack/content'

export interface ProgressRow {
  module_slug: string
  status: string
  artefact_url: string | null
  artefact_note: string | null
  checkpoint_passed: boolean
  next_action: string | null
}

export function ProgressChecklist({ rows }: { rows: ProgressRow[] }) {
  const bySlug = new Map(rows.map((r) => [r.module_slug, r]))
  const passed = rows.filter((r) => r.checkpoint_passed).length

  return (
    <div>
      <p className="text-sm text-gray-light">
        {passed} of {COURSE_MODULES.length} checkpoints passed.
      </p>

      <ol className="mt-6 space-y-3">
        {COURSE_MODULES.map((m) => {
          const row = bySlug.get(m.slug)
          const status = row?.checkpoint_passed
            ? 'Passed'
            : row?.artefact_url || row?.artefact_note
              ? 'Saved — waiting for the check'
              : row?.status === 'started'
                ? 'In progress'
                : 'Not started'

          return (
            <li key={m.slug} className="rounded-xl border border-gray-border bg-gray-dark p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-widest text-gray-light">
                    Stage {m.stage} · Session {m.n}
                  </p>
                  <p className="mt-1 font-medium">{m.name}</p>
                </div>
                <span
                  className={`text-sm ${row?.checkpoint_passed ? 'text-accent' : 'text-gray-light'}`}
                >
                  {status}
                </span>
              </div>

              {row?.artefact_url && (
                <p className="mt-3 break-all text-sm">
                  <a
                    href={row.artefact_url}
                    className="text-accent underline underline-offset-4"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {row.artefact_url}
                  </a>
                </p>
              )}

              {!row?.artefact_url && row?.artefact_note && (
                <p className="mt-3 whitespace-pre-wrap text-sm text-accent">{row.artefact_note}</p>
              )}

              {!row?.checkpoint_passed && (
                <p className="mt-3 text-sm text-gray-light">
                  <Link
                    href={`/own-your-stack/modules/${m.slug}`}
                    className="text-accent underline underline-offset-4"
                  >
                    Open the session
                  </Link>
                  {row?.next_action ? ` — ${row.next_action}` : ''}
                </p>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
