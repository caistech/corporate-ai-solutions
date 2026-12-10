import { supabaseAdmin } from '@/lib/supabase'
import { COURSE_MODULES, moduleBySlug, nextModule } from './content'

export type CourseToolResult = { ok: true; data: unknown } | { ok: false; error: string }

/**
 * One executor for the course tools, shared by the voice agent's route and the text coach.
 * Identity is never a tool argument — the caller resolves the student from the cookie.
 *
 * `pass_checkpoint` refuses unless a link is already saved for that session, so neither a
 * persuasive student nor a prompt-injected model can pass a checkpoint out of thin air.
 */
export async function runCourseTool(
  studentId: string,
  tool: string,
  args: Record<string, unknown> = {},
  via: 'voice' | 'text' = 'voice'
): Promise<CourseToolResult> {
  const admin = supabaseAdmin()

  if (tool === 'get_progress') {
    const { data } = await admin
      .from('course_progress')
      .select('module_slug, status, checkpoint_passed, artefact_url, artefact_note, next_action')
      .eq('student_id', studentId)

    const rows = data ?? []
    return {
      ok: true,
      data: {
        modules: COURSE_MODULES.map((m) => {
          const row = rows.find((r) => r.module_slug === m.slug)
          return {
            n: m.n,
            slug: m.slug,
            name: m.name,
            stage: m.stage,
            passed: Boolean(row?.checkpoint_passed),
            artefact_url: row?.artefact_url ?? null,
            artefact_note: row?.artefact_note ?? null,
            next_action: row?.next_action ?? null,
          }
        }),
      },
    }
  }

  if (tool === 'get_module') {
    const mod = moduleBySlug(String(args.slug ?? ''))
    if (!mod) return { ok: false, error: 'unknown module' }
    return { ok: true, data: { module: mod } }
  }

  if (tool === 'next_module') {
    const { data } = await admin
      .from('course_progress')
      .select('module_slug')
      .eq('student_id', studentId)
      .eq('checkpoint_passed', true)

    const next = nextModule((data ?? []).map((r) => r.module_slug as string))
    return { ok: true, data: { next: next ?? null, done: !next } }
  }

  if (tool === 'record_answer') {
    const field = String(args.field ?? '').trim()
    const value = String(args.value ?? '')
    const provenance = args.provenance === 'voice' ? 'voice' : 'text'

    if (!field) return { ok: false, error: 'field required' }

    const { error } = await admin
      .from('course_answers')
      .insert({ student_id: studentId, field, value, provenance })

    if (error) return { ok: false, error: 'not saved' }
    return { ok: true, data: { saved: true } }
  }

  if (tool === 'pass_checkpoint') {
    const slug = String(args.slug ?? '')
    const evidence = String(args.evidence ?? '').trim()
    const mod = moduleBySlug(slug)

    if (!mod) return { ok: false, error: 'unknown module' }
    if (!evidence) return { ok: false, error: 'evidence required — say what you actually saw' }

    const { data: progress } = await admin
      .from('course_progress')
      .select('artefact_url, artefact_note')
      .eq('student_id', studentId)
      .eq('module_slug', slug)
      .maybeSingle()

    if (!progress?.artefact_url && !progress?.artefact_note) {
      return {
        ok: false,
        error:
          'Nothing is saved for this session. Ask the student to save the link or the list on the session page first.',
      }
    }

    const { error } = await admin.from('course_progress').upsert(
      {
        student_id: studentId,
        stage: mod.stage,
        module_slug: slug,
        status: 'checkpoint_passed',
        checkpoint_passed: true,
        next_action: null,
      },
      { onConflict: 'student_id,module_slug' }
    )

    if (error) return { ok: false, error: 'not saved' }

    await admin.from('course_events').insert({
      student_id: studentId,
      kind: 'checkpoint_passed',
      detail: { slug, evidence, via },
    })

    return { ok: true, data: { passed: slug } }
  }

  if (tool === 'get_scaffold_inventory') {
    const inventory = moduleBySlug('inventory-the-scaffold')
    const questions = inventory?.checklist ?? []

    if (questions.length === 0) return { ok: true, data: { items: [] } }

    const { data } = await admin
      .from('course_answers')
      .select('field, value, asked_at')
      .eq('student_id', studentId)
      .in(
        'field',
        questions.map((q) => q.field)
      )
      .order('asked_at', { ascending: false })

    const latest = new Map<string, string>()
    for (const row of data ?? []) {
      const field = row.field as string
      if (!latest.has(field)) latest.set(field, row.value as string)
    }

    return {
      ok: true,
      data: {
        items: questions.map((q) => ({
          field: q.field,
          label: q.label,
          value: latest.get(q.field) ?? null,
        })),
      },
    }
  }

  if (tool === 'get_repo_context') {
    const { data: progress } = await admin
      .from('course_progress')
      .select('artefact_url')
      .eq('student_id', studentId)
      .eq('module_slug', 'connect-the-repo')
      .maybeSingle()

    const { data: path } = await admin
      .from('course_answers')
      .select('value')
      .eq('student_id', studentId)
      .eq('field', 'repo_local_path')
      .order('asked_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    return {
      ok: true,
      data: {
        repo_url: progress?.artefact_url ?? null,
        repo_local_path: path?.value ?? null,
      },
    }
  }

  return { ok: false, error: 'unknown tool' }
}
