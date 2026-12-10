// @explanatory-header-exempt — hand-built explanatory header (what this is / what to do / why).
import Link from 'next/link'
import { COURSE_MODULES } from '@/lib/own-your-stack/content'
import { getCourseAccess } from '@/lib/own-your-stack/access'
import { supabaseAdmin } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

export default async function ModulesPage() {
  const access = await getCourseAccess()
  const passed = new Set<string>()

  if (access.studentId) {
    const { data } = await supabaseAdmin()
      .from('course_progress')
      .select('module_slug, checkpoint_passed')
      .eq('student_id', access.studentId)
      .eq('checkpoint_passed', true)
    for (const row of data ?? []) passed.add(row.module_slug as string)
  }

  const stages: { stage: 1 | 2; title: string; blurb: string }[] = [
    { stage: 1, title: 'Stage 1 — Own the code', blurb: 'Your builder keeps running. You own the repo and the harness.' },
    { stage: 2, title: 'Stage 2 — Make it live', blurb: 'Deploy from your repo, move the domain, leave the builder.' },
  ]

  return (
    <div className="space-y-10">
      <header>
        <p className="mb-3 font-medium text-accent">The course</p>
        <h1 className="text-3xl">Six sessions, one step at a time.</h1>
        <p className="mt-4 text-gray-light">
          Morgan walks you through each step. Nothing is marked done until she can see the result —
          a repo, a branch, a pull request, a live URL.
        </p>
      </header>

      {stages.map((stage) => {
        const modules = COURSE_MODULES.filter((m) => m.stage === stage.stage)
        const stageOpen = access.products.includes(stage.stage === 1 ? 'own' : 'control')

        return (
          <section key={stage.stage}>
            <h2 className="text-xl">{stage.title}</h2>
            <p className="mt-1 text-sm text-gray-light">{stage.blurb}</p>

            <div className="mt-4 space-y-3">
              {modules.map((m) => {
                const done = passed.has(m.slug)
                return (
                  <Link
                    key={m.slug}
                    href={stageOpen ? `/own-your-stack/modules/${m.slug}` : '#'}
                    aria-disabled={!stageOpen}
                    className={`flex items-start justify-between gap-4 rounded-xl border p-5 transition-colors ${
                      stageOpen
                        ? 'border-gray-border bg-gray-dark hover:border-accent'
                        : 'border-gray-border bg-gray-dark/40 opacity-60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-widest text-gray-light">
                        {done ? 'Passed' : `Session ${m.n}`}
                      </p>
                      <p className="mt-1 font-medium">{m.name}</p>
                      <p className="mt-1 text-sm text-gray-light">{m.goal}</p>
                    </div>
                    <span className="shrink-0 text-sm text-gray-light">{done ? '✓' : '→'}</span>
                  </Link>
                )
              })}
            </div>

            {!stageOpen && (
              <p className="mt-3 text-sm text-gray-light">
                Stage 2 is locked until you own it. It is a separate purchase —{' '}
                <a
                  href="mailto:dennis@corporateaisolutions.com?subject=Control%20Your%20Stack%20(%2499)"
                  className="text-accent underline underline-offset-4"
                >
                  ask about Control Your Stack ($99)
                </a>
                .
              </p>
            )}
          </section>
        )
      })}
    </div>
  )
}
