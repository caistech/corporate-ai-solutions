'use client'

import { useState } from 'react'
import { VoiceWidget } from '@caistech/elevenlabs-convai/react'
import { OWN_YOUR_STACK_AGENT_ID, hasOwnYourStackAgent } from '@/voice.config'

const CONTACT_EMAIL = 'dennis@corporateaisolutions.com'

/**
 * The landing-page voice surface. Consumes the shared VoiceWidget (the Kira shape) — never a fork.
 *
 * The guide's prompt is baked at provision time (scripts/provision-own-your-stack-agent.ts) and
 * client overrides are disabled on the agent, so there is nothing here to drift or be injected.
 *
 * `onTextFallbackSubmit` is wired because the widget hands typed fallback input to that optional
 * callback and clears the box regardless: without it, a visitor with no microphone types a
 * question and gets silence (TESTING_STANDARD §2.2). With it, the question is shown back and can
 * be sent, so nothing is swallowed.
 */
export function OwnYourStackVoice() {
  const [fallbackText, setFallbackText] = useState<string | null>(null)

  if (!hasOwnYourStackAgent()) return null

  const mailto = fallbackText
    ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Own Your Stack question')}&body=${encodeURIComponent(fallbackText)}`
    : undefined

  return (
    <div className="oys-voice min-w-0">
      <VoiceWidget
        agentId={OWN_YOUR_STACK_AGENT_ID}
        mode="clarifier"
        placement="inline"
        title="Talk it through — ask what Stage 1 changes, or whether your builder exports."
        coachName="Morgan"
        avatarUrl="/female_avatar.jpeg"
        transcript
        textFallback
        textInput
        onTextFallbackSubmit={(text: string) => setFallbackText(text)}
      />

      {fallbackText && (
        <div className="mt-4 rounded-lg border border-orange/30 bg-orange/10 p-4 text-sm">
          <p className="font-medium text-orange">Voice did not connect, so here is your question:</p>
          <p className="mt-1 text-gray-light">&ldquo;{fallbackText}&rdquo;</p>
          <p className="mt-2">
            <a className="text-accent underline underline-offset-4" href={mailto}>
              Send it to Dennis
            </a>{' '}
            and he will answer.
          </p>
        </div>
      )}
    </div>
  )
}
