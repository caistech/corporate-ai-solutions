'use server'

import { revalidatePath } from 'next/cache'
import { getCourseAccess } from '@/lib/own-your-stack/access'
import { supabaseAdmin } from '@/lib/supabase'
import { moduleBySlug } from '@/lib/own-your-stack/content'

/**
 * Record the artefact the founder produced. This is not a checkpoint pass — the coach verifies
 * the checkpoint by pulling progress. Saving an artefact only moves the module to
 * `artefact_ready`.
 */
export async function saveArtefact(formData: FormData): Promise<void> {
  const slug = String(formData.get('slug') ?? '')
  const artefactUrl = String(formData.get('artefact_url') ?? '').trim()
  const mod = moduleBySlug(slug)

  if (!mod || !/^https?:\/\//i.test(artefactUrl)) return

  const access = await getCourseAccess()
  if (!access.studentId) return

  const { error } = await supabaseAdmin()
    .from('course_progress')
    .upsert(
      {
        student_id: access.studentId,
        stage: mod.stage,
        module_slug: slug,
        artefact_url: artefactUrl,
        status: 'artefact_ready',
        next_action: 'Send Morgan the link in the coach panel — she will check it.',
      },
      { onConflict: 'student_id,module_slug' }
    )

  if (error) {
    console.error('[own-your-stack/artefact] save failed:', error.message)
    return
  }

  revalidatePath(`/own-your-stack/modules/${slug}`)
  revalidatePath('/own-your-stack/progress')
}
