import { NextResponse, type NextRequest } from 'next/server'
import { getCourseAccess } from '@/lib/own-your-stack/access'
import { supabaseAdmin } from '@/lib/supabase'
import { COURSE_MODULES, moduleBySlug, nextModule } from '@/lib/own-your-stack/content'

/**
 * The coach's tools. The agent calls these from the browser; the student is resolved from the
 * cookie server-side, never from anything the agent sends. Service role after that resolution.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const tool = typeof body?.tool === 'string' ? body.tool : ''
  const args = (body?.args ?? {}) as Record<string, unknown>

  const access = await getCourseAccess()
  if (!access.studentId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const admin = supabaseAdmin()

  if (tool === 'get_progress') {
    const { data } = await admin
      .from('course_progress')
      .select('module_slug, status, checkpoint_passed, artefact_url, next_action')
      .eq('student_id', access.studentId)

    const rows = data ?? []
    return NextResponse.json({
      modules: COURSE_MODULES.map((m) => {
        const row = rows.find((r) => r.module_slug === m.slug)
        return {
          n: m.n,
          slug: m.slug,
          name: m.name,
          stage: m.stage,
          passed: Boolean(row?.checkpoint_passed),
          artefact_url: row?.artefact_url ?? null,
          next_action: row?.next_action ?? null,
        }
      }),
    })
  }

  if (tool === 'get_module') {
    const mod = moduleBySlug(String(args.slug ?? ''))
    if (!mod) return NextResponse.json({ error: 'unknown module' }, { status: 404 })
    return NextResponse.json({ module: mod })
  }

  if (tool === 'next_module') {
    const { data } = await admin
      .from('course_progress')
      .select('module_slug')
      .eq('student_id', access.studentId)
      .eq('checkpoint_passed', true)

    const next = nextModule((data ?? []).map((r) => r.module_slug as string))
    return NextResponse.json({ next: next ?? null, done: !next })
  }

  if (tool === 'record_answer') {
    const field = String(args.field ?? '').trim()
    const value = String(args.value ?? '')
    const provenance = args.provenance === 'text' ? 'text' : 'voice'

    if (!field) return NextResponse.json({ error: 'field required' }, { status: 400 })

    const { error } = await admin.from('course_answers').insert({
      student_id: access.studentId,
      field,
      value,
      provenance,
    })

    if (error) {
      console.error('[own-your-stack/tools] record_answer failed:', error.message)
      return NextResponse.json({ error: 'not saved' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  }

  if (tool === 'pass_checkpoint') {
    const slug = String(args.slug ?? '')
    const evidence = String(args.evidence ?? '').trim()
    const mod = moduleBySlug(slug)

    if (!mod) return NextResponse.json({ error: 'unknown module' }, { status: 404 })
    if (!evidence) {
      return NextResponse.json(
        { error: 'evidence required — the coach must say what it saw' },
        { status: 400 }
      )
    }

    const { error } = await admin.from('course_progress').upsert(
      {
        student_id: access.studentId,
        stage: mod.stage,
        module_slug: slug,
        status: 'checkpoint_passed',
        checkpoint_passed: true,
        next_action: null,
      },
      { onConflict: 'student_id,module_slug' }
    )

    if (error) {
      console.error('[own-your-stack/tools] pass_checkpoint failed:', error.message)
      return NextResponse.json({ error: 'not saved' }, { status: 500 })
    }

    await admin.from('course_events').insert({
      student_id: access.studentId,
      kind: 'checkpoint_passed',
      detail: { slug, evidence },
    })

    return NextResponse.json({ ok: true, passed: slug })
  }

  return NextResponse.json({ error: 'unknown tool' }, { status: 400 })
}
