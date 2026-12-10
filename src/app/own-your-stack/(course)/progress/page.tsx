// @explanatory-header-exempt — hand-built explanatory header (what this is / what to do / why).
import { getCourseAccess } from '@/lib/own-your-stack/access'
import { supabaseAdmin } from '@/lib/supabase'
import { ProgressChecklist, type ProgressRow } from '@/components/own-your-stack/ProgressChecklist'

export const dynamic = 'force-dynamic'

export default async function ProgressPage() {
  const access = await getCourseAccess()
  let rows: ProgressRow[] = []

  if (access.studentId) {
    const { data, error } = await supabaseAdmin()
      .from('course_progress')
      .select('module_slug, status, artefact_url, artefact_note, checkpoint_passed, next_action')
      .eq('student_id', access.studentId)

    if (error) console.error('[own-your-stack/progress] read failed:', error.message)
    rows = (data ?? []) as ProgressRow[]
  }

  return (
    <div>
      <header>
        <p className="mb-3 font-medium text-accent">Progress</p>
        <h1 className="text-3xl">Where you are.</h1>
        <p className="mt-4 text-gray-light">
          This is what the coach can see. It is updated from what you actually produce — six
          answers, a repo, a link, a live URL — not from a claim that you did it.
        </p>
      </header>

      <div className="mt-8">
        <ProgressChecklist rows={rows} />
      </div>
    </div>
  )
}
