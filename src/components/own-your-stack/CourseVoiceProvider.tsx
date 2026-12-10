'use client'

import { useMemo, useState } from 'react'
import { VoiceWidget } from '@caistech/elevenlabs-convai/react'
import { OWN_YOUR_STACK_AGENT_ID, hasOwnYourStackAgent } from '@/voice.config'

async function callTool(tool: string, args: Record<string, unknown> = {}): Promise<string> {
  const res = await fetch('/api/own-your-stack/tools', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tool, args }),
  })
  return JSON.stringify(await res.json())
}

/**
 * The in-course coach. Mounted in the course layout so the conversation survives navigation.
 *
 * Phase 1a uses the dedicated Own Your Stack agent. It is still a public agent id; the
 * authenticated, signed-URL coach (with server-side memory) is the next step. The client tools
 * are wired here and served by /api/own-your-stack/tools, which resolves the student from the
 * cookie — never from anything the agent sends.
 */
export function CourseVoiceProvider() {
  const [fallbackText, setFallbackText] = useState<string | null>(null)

  const clientTools = useMemo(
    () => ({
      get_progress: () => callTool('get_progress'),
      get_module: (args: Record<string, unknown>) => callTool('get_module', args),
      next_module: () => callTool('next_module'),
      record_answer: (args: Record<string, unknown>) => callTool('record_answer', args),
      pass_checkpoint: (args: Record<string, unknown>) => callTool('pass_checkpoint', args),
    }),
    []
  )

  if (!hasOwnYourStackAgent()) return null

  return (
    <div className="oys-voice min-w-0 overflow-hidden rounded-2xl border border-gray-border bg-gray-dark p-4">
      <VoiceWidget
        agentId={OWN_YOUR_STACK_AGENT_ID}
        mode="interview"
        placement="inline"
        title="Talk it through — Morgan takes you step by step."
        coachName="Morgan"
        avatarUrl="/female_avatar.jpeg"
        transcript
        textFallback
        textInput
        clientTools={clientTools}
        onConnect={async (conversationId: string) => {
          await fetch('/api/own-your-stack/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ conversationId }),
          })
        }}
        onTextFallbackSubmit={async (text: string) => {
          setFallbackText(text)
          // Never swallow a typed question: persist it so the next session can pick it up.
          await callTool('record_answer', {
            field: 'fallback_question',
            value: text,
            provenance: 'text',
          })
        }}
      />

      {fallbackText && (
        <p className="mt-3 text-sm text-orange">
          Saved your question: &ldquo;{fallbackText}&rdquo;. The coach could not connect here, so it
          is recorded for your next session.
        </p>
      )}
    </div>
  )
}
