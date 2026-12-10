import { NextResponse, type NextRequest } from 'next/server'
import { getCourseAccess } from '@/lib/own-your-stack/access'
import { supabaseAdmin } from '@/lib/supabase'
import { OWN_YOUR_STACK_AGENT_ID } from '@/voice.config'

/** Bind an ElevenLabs conversation to the signed-in student. Identity is server-derived. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const conversationId =
    typeof body?.conversationId === 'string' ? body.conversationId.trim() : ''

  if (!conversationId) {
    return NextResponse.json({ error: 'conversationId required' }, { status: 400 })
  }

  const access = await getCourseAccess()
  if (!access.studentId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const { error } = await supabaseAdmin()
    .from('course_sessions')
    .upsert(
      {
        student_id: access.studentId,
        conversation_id: conversationId,
        agent: OWN_YOUR_STACK_AGENT_ID,
      },
      { onConflict: 'conversation_id' }
    )

  if (error) {
    console.error('[own-your-stack/session] bind failed:', error.message)
    return NextResponse.json({ error: 'not saved' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
