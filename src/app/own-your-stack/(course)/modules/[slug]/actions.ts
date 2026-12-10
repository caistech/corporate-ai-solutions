'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getCourseAccess } from '@/lib/own-your-stack/access'
import { supabaseAdmin } from '@/lib/supabase'
import { COURSE_MODULES, moduleBySlug } from '@/lib/own-your-stack/content'

/**
 * Record the artefact the founder produced. This is not a checkpoint pass — the coach verifies
 * the checkpoint. Saving an artefact only moves the module to `artefact_ready`.
 *
 * The inventory session produces a written list, not a URL, so it saves a note instead.
 */
export async function saveArtefact(formData: FormData): Promise<void> {
  const slug = String(formData.get('slug') ?? '')
  const mod = moduleBySlug(slug)

  if (!mod) return

  const access = await getCourseAccess()
  if (!access.studentId) return

  const admin = supabaseAdmin()
  const isNote = mod.artefactKind === 'note'
  const note = String(formData.get('artefact_note') ?? '').trim()
  const url = String(formData.get('artefact_url') ?? '').trim()

  if (isNote && !note) return
  if (!isNote && !/^https?:\/\//i.test(url)) return

  const { error } = await supabaseAdmin()
    .from('course_progress')
    .upsert(
      {
        student_id: access.studentId,
        stage: mod.stage,
        module_slug: slug,
        artefact_url: isNote ? null : url,
        artefact_note: isNote ? note.slice(0, 4000) : null,
        status: 'artefact_ready',
        next_action: 'Send Morgan what you produced in the coach panel — she checks it.',
      },
      { onConflict: 'student_id,module_slug' }
    )

  if (error) {
    console.error('[own-your-stack/artefact] save failed:', error.message)
    return
  }

  // Session 2 also captures the folder on her computer, so Session 3's `cd` is filled in.
  if (slug === 'connect-the-repo') {
    const repoLocalPath = String(formData.get('repo_local_path') ?? '').trim()

    if (repoLocalPath) {
      await admin
        .from('course_answers')
        .delete()
        .eq('student_id', access.studentId)
        .eq('field', 'repo_local_path')

      await admin.from('course_answers').insert({
        student_id: access.studentId,
        field: 'repo_local_path',
        value: repoLocalPath,
        provenance: 'text',
      })
    }
  }

  revalidatePath(`/own-your-stack/modules/${slug}`)
  revalidatePath('/own-your-stack/progress')
}

/**
 * The scaffold inventory: six standard questions, each answered "the builder" or "me".
 * Stored as six structured course_answers rows so the coach can read them in this session and
 * every later one, plus a human-readable summary on the progress row.
 */
export async function saveScaffoldInventory(formData: FormData): Promise<void> {
  const slug = String(formData.get('slug') ?? '')
  const mod = moduleBySlug(slug)

  if (!mod || mod.artefactKind !== 'checklist' || !mod.checklist) return

  const access = await getCourseAccess()
  if (!access.studentId) return

  const answers = mod.checklist.map((q) => ({
    field: q.field,
    label: q.label,
    value: String(formData.get(q.field) ?? ''),
  }))

  if (answers.some((a) => a.value !== 'builder' && a.value !== 'user')) return

  const admin = supabaseAdmin()
  const fields = answers.map((a) => a.field)

  await admin.from('course_answers').delete().eq('student_id', access.studentId).in('field', fields)

  const { error } = await admin.from('course_answers').insert(
    answers.map((a) => ({
      student_id: access.studentId,
      field: a.field,
      value: a.value,
      provenance: 'text',
    }))
  )

  if (error) {
    console.error('[own-your-stack/scaffold] save failed:', error.message)
    return
  }

  const summary = answers
    .map((a) => `${a.label}: ${a.value === 'builder' ? 'the builder' : 'me'}`)
    .join('\n')

  // The six answers ARE the check: the server verifies all six are present and valid, so this
  // checkpoint passes on save. Morgan still reads them back in conversation — but the student must
  // never be left at "waiting for the check" after doing exactly what she was asked.
  await admin.from('course_progress').upsert(
    {
      student_id: access.studentId,
      stage: mod.stage,
      module_slug: slug,
      artefact_url: null,
      artefact_note: summary,
      status: 'checkpoint_passed',
      checkpoint_passed: true,
      next_action: null,
    },
    { onConflict: 'student_id,module_slug' }
  )

  await admin.from('course_events').insert({
    student_id: access.studentId,
    kind: 'checkpoint_passed',
    detail: { slug, evidence: 'six scaffold answers recorded', via: 'system' },
  })

  revalidatePath(`/own-your-stack/modules/${slug}`)
  revalidatePath('/own-your-stack/progress')

  // All six are in and the checkpoint has passed — move her on rather than leaving her on a page
  // she has finished.
  const next = COURSE_MODULES.find((m) => m.n === mod.n + 1)
  redirect(next ? `/own-your-stack/modules/${next.slug}` : '/own-your-stack/progress')
}
