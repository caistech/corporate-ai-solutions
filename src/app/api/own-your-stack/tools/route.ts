import { NextResponse, type NextRequest } from 'next/server'
import { getCourseAccess } from '@/lib/own-your-stack/access'
import { runCourseTool } from '@/lib/own-your-stack/tools'

/**
 * The voice agent's tools. The agent calls these from the browser; the student is resolved from
 * the cookie server-side, never from anything the agent sends.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const tool = typeof body?.tool === 'string' ? body.tool : ''
  const args = (body?.args ?? {}) as Record<string, unknown>

  const access = await getCourseAccess()
  if (!access.studentId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const result = await runCourseTool(access.studentId, tool, args, 'voice')
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }

  return NextResponse.json(result.data)
}
