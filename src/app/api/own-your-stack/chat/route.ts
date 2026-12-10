import { NextResponse, type NextRequest } from 'next/server'
import { getCourseAccess } from '@/lib/own-your-stack/access'
import { supabaseAdmin } from '@/lib/supabase'
import { runCoachChat, type ChatMessage } from '@/lib/own-your-stack/coach-chat'

/** The course's text coach. Identity from the cookie; history is the client's last few turns. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const message = typeof body?.message === 'string' ? body.message.trim() : ''

  const history: ChatMessage[] = Array.isArray(body?.history)
    ? body.history
        .filter(
          (m: unknown): m is ChatMessage =>
            Boolean(m) &&
            typeof m === 'object' &&
            ((m as ChatMessage).role === 'user' || (m as ChatMessage).role === 'assistant') &&
            typeof (m as ChatMessage).content === 'string'
        )
        .slice(-12)
    : []

  if (!message) {
    return NextResponse.json({ error: 'message required' }, { status: 400 })
  }

  const access = await getCourseAccess()
  if (!access.studentId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  // Persist the student's message before answering, so nothing typed is ever lost.
  const { error: saveError } = await supabaseAdmin().from('course_answers').insert({
    student_id: access.studentId,
    field: 'chat_message',
    value: message,
    provenance: 'text',
  })
  if (saveError) console.error('[own-your-stack/chat] save failed:', saveError.message)

  const { reply, passed } = await runCoachChat(access.studentId, history, message)

  return NextResponse.json({ reply, passed })
}
