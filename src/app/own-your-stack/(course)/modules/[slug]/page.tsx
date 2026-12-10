// @explanatory-header-exempt — hand-built explanatory header (what this is / what to do / why).
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCourseAccess } from '@/lib/own-your-stack/access'
import { supabaseAdmin } from '@/lib/supabase'
import { COURSE_MODULES, moduleBySlug } from '@/lib/own-your-stack/content'
import { SubmitButton } from '@/components/own-your-stack/SubmitButton'
import { CommandBlock } from '@/components/own-your-stack/CommandBlock'
import { ScaffoldInventoryForm } from '@/components/own-your-stack/ScaffoldInventoryForm'
import { saveArtefact } from './actions'

export const dynamic = 'force-dynamic'

export default async function ModulePage({ params }: { params: { slug: string } }) {
  const mod = moduleBySlug(params.slug)
  if (!mod) notFound()

  const access = await getCourseAccess()
  const stageOpen = access.products.includes(mod.stage === 1 ? 'own' : 'control')

  if (!stageOpen) {
    return (
      <div className="py-16">
        <p className="mb-3 font-medium text-orange">Stage 2</p>
        <h1 className="text-3xl">{mod.name} is locked.</h1>
        <p className="mt-4 max-w-2xl text-gray-light">
          Stage 2 is a separate purchase.{' '}
          <a
            href="mailto:dennis@corporateaisolutions.com?subject=Control%20Your%20Stack%20(%2499)"
            className="text-accent underline underline-offset-4"
          >
            Ask about Control Your Stack ($99)
          </a>{' '}
          and this session opens.
        </p>
        <p className="mt-6">
          <Link href="/own-your-stack/modules" className="text-accent underline underline-offset-4">
            Back to the modules
          </Link>
        </p>
      </div>
    )
  }

  let artefactUrl: string | null = null
  let artefactNote: string | null = null

  if (access.studentId) {
    const { data } = await supabaseAdmin()
      .from('course_progress')
      .select('artefact_url, artefact_note')
      .eq('student_id', access.studentId)
      .eq('module_slug', mod.slug)
      .maybeSingle()
    artefactUrl = (data?.artefact_url as string | null) ?? null
    artefactNote = (data?.artefact_note as string | null) ?? null
  }

  const isNote = mod.artefactKind === 'note'
  const isChecklist = mod.artefactKind === 'checklist'
  const isConnect = mod.slug === 'connect-the-repo'
  const nextMod = COURSE_MODULES.find((m) => m.n === mod.n + 1)

  // The folder on her computer, captured in Session 2, so Session 3's `cd` is filled in.
  let repoLocalPath: string | null = null
  if (access.studentId && (isConnect || mod.slug === 'stand-up-your-harness')) {
    const { data } = await supabaseAdmin()
      .from('course_answers')
      .select('value')
      .eq('student_id', access.studentId)
      .eq('field', 'repo_local_path')
      .order('asked_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    repoLocalPath = (data?.value as string | null) ?? null
  }

  const steps = mod.steps?.map((step) =>
    mod.slug === 'stand-up-your-harness' && step.title === 'Go to your repo folder' && repoLocalPath
      ? { ...step, command: `cd "${repoLocalPath}"` }
      : step
  )

  let scaffoldAnswers: Record<string, string> = {}
  if (isChecklist && mod.checklist && access.studentId) {
    const fields = mod.checklist.map((q) => q.field)
    const { data } = await supabaseAdmin()
      .from('course_answers')
      .select('field, value, asked_at')
      .eq('student_id', access.studentId)
      .in('field', fields)
      .order('asked_at', { ascending: false })

    for (const row of data ?? []) {
      const field = row.field as string
      if (!(field in scaffoldAnswers)) scaffoldAnswers[field] = row.value as string
    }
  }

  return (
    <article className="space-y-8">
      <header>
        <p className="text-xs uppercase tracking-widest text-gray-light">
          Stage {mod.stage} · Session {mod.n}
        </p>
        <h1 className="mt-2 text-3xl">{mod.name}</h1>
        <p className="mt-4 text-gray-light">{mod.goal}</p>
      </header>

      <section>
        <h2 className="text-lg">You do</h2>
        <p className="mt-2 text-gray-light">{mod.youDo}</p>

        {steps && (
          <ol className="mt-4 space-y-3">
            {steps.map((step, index) => (
              <li key={step.title} className="rounded-xl border border-gray-border bg-black/30 p-4">
                <div className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-black">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium">{step.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-gray-light">{step.detail}</p>
                    {step.command && <CommandBlock command={step.command} />}
                    {mod.slug === 'stand-up-your-harness' &&
                      step.title === 'Go to your repo folder' &&
                      !repoLocalPath && (
                        <Link
                          href="/own-your-stack/modules/connect-the-repo"
                          className="mt-2 inline-flex min-h-[44px] items-center text-sm text-accent underline underline-offset-4"
                        >
                          Open Session 2 and add the folder →
                        </Link>
                      )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}

        <p className="mt-3 text-sm text-gray-light">
          Morgan talks you through each step as you go — you are not doing this alone.
        </p>
      </section>

      <section>
        <h2 className="text-lg">Why it works</h2>
        <p className="mt-2 text-gray-light">{mod.why}</p>
      </section>

      <section>
        <h2 className="text-lg">How the coach knows</h2>
        <p className="mt-2 text-gray-light">{mod.proves}</p>
      </section>

      <section className="rounded-2xl border border-accent/40 bg-accent/5 p-5">
        <h2 className="text-lg">The check</h2>
        <p className="mt-2 text-sm text-gray-light">{mod.checkpoint}</p>
      </section>

      {isChecklist ? (
        <section>
          <h2 className="text-lg">Your answers</h2>
          <p className="mt-2 text-sm text-gray-light">
            Who set each one up — the builder, or you? Morgan sees your answers and carries them into
            the next sessions.
          </p>
          <div className="mt-4">
            <ScaffoldInventoryForm
              slug={mod.slug}
              items={mod.checklist ?? []}
              initial={scaffoldAnswers}
            />
          </div>
          {artefactNote && (
            <p className="mt-3 whitespace-pre-wrap text-sm text-gray-light">
              Saved: <span className="text-accent">{artefactNote}</span>
            </p>
          )}
        </section>
      ) : (
        <section>
          <h2 className="text-lg">{isNote ? 'Your notes' : 'Your link'}</h2>
          <p className="mt-2 text-sm text-gray-light">
            {isNote
              ? 'Write what you found — the answer, whether it worked, and any error. Morgan reads this when you talk to her; it is what she checks against.'
              : 'Paste the link to what you produced — the repo, the branch, the pull request, the live URL. Morgan checks it when you next talk to her; this link is what she looks at.'}
          </p>

          <form action={saveArtefact} className="mt-4 space-y-3">
            <input type="hidden" name="slug" value={mod.slug} />
            {isNote ? (
              <label className="block">
                <span className="text-sm text-gray-light">What you found</span>
                <textarea
                  name="artefact_note"
                  required
                  rows={6}
                  defaultValue={artefactNote ?? ''}
                  placeholder={
                    'The assistant said: …\nThe app started: yes / no\nThe first error (if any): …'
                  }
                  className="mt-1 w-full rounded-lg border border-gray-border bg-black px-3 py-2 text-base text-white outline-none focus:border-accent"
                />
              </label>
            ) : (
              <label className="block">
                <span className="text-sm text-gray-light">Link to what you made</span>
                <input
                  type="url"
                  name="artefact_url"
                  required
                  defaultValue={artefactUrl ?? ''}
                  placeholder="https://github.com/you/your-app"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-gray-border bg-black px-3 text-base text-white outline-none focus:border-accent"
                />
              </label>
            )}

            {isConnect && (
              <label className="block">
                <span className="text-sm text-gray-light">
                  Folder on your computer (the path you will open in the next session)
                </span>
                <input
                  type="text"
                  name="repo_local_path"
                  defaultValue={repoLocalPath ?? ''}
                  placeholder="C:\\Users\\you\\projects\\my-app  or  /Users/you/projects/my-app"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-gray-border bg-black px-3 text-base text-white outline-none focus:border-accent"
                />
              </label>
            )}
            <SubmitButton pendingLabel="Saving…">
              {isNote ? 'Save your notes' : 'Save your link'}
            </SubmitButton>
          </form>

          {isNote && artefactNote && (
            <p className="mt-3 whitespace-pre-wrap text-sm text-gray-light">
              Saved: <span className="text-accent">{artefactNote}</span>
            </p>
          )}
          {!isNote && artefactUrl && (
            <p className="mt-3 break-all text-sm text-gray-light">
              Saved: <span className="text-accent">{artefactUrl}</span>
            </p>
          )}
        </section>
      )}

      <p className="flex flex-wrap gap-5 text-sm">
        <Link href="/own-your-stack/modules" className="text-accent underline underline-offset-4">
          Back to the modules
        </Link>
        {nextMod && (
          <Link
            href={`/own-your-stack/modules/${nextMod.slug}`}
            className="text-accent underline underline-offset-4"
          >
            Next: {nextMod.name} →
          </Link>
        )}
      </p>
    </article>
  )
}
