'use client'

import { useState } from 'react'
import { VoiceWidget } from '@caistech/elevenlabs-convai/react'
import { OWN_YOUR_STACK_AGENT_ID, hasOwnYourStackAgent } from '@/voice.config'

const CONTACT_EMAIL = 'dennis@corporateaisolutions.com'

const COURSE_PROMPT = [
  'You are Morgan, the voice guide for Own Your Stack, a two-stage programme for founders whose',
  'builder (Emergent, Lovable, Base44 or Bolt) has become friction.',
  '',
  'Stage 1 — Own Your Stack, USD $79 + tax. The founder gets a true copy of their source in a',
  'GitHub repo they own, and stands up their own coding harness on it. The builder keeps running',
  'their app. Changes the harness makes stay on a branch and do not reach the live app yet.',
  'Stage 2 — Control Your Stack, USD $99 + tax. The cutover: deploy from their repo, move secrets,',
  'data and domain, and leave the builder.',
  '',
  'Be concrete and brief. Ask what builder they are on and whether it connects to GitHub, because',
  'that decides how safely the harness can work. Do not invent product features or promise that a',
  'builder pulls from the repo. If asked about price, state the two prices and that it is sold',
  'through their advisor. Keep answers under 90 seconds.',
].join('\n')

/**
 * The landing-page voice surface. Consumes the shared VoiceWidget (the Kira shape) — never a fork.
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
    <div>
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
        overrides={{
          agent: {
            firstMessage:
              "Hi — I'm Morgan. Ask me anything about getting your code off the builder: what Stage 1 changes, whether yours connects to GitHub, or what Stage 2 involves. Which builder are you on?",
            prompt: { prompt: COURSE_PROMPT },
          },
        }}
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
