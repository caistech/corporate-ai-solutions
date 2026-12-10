'use client'

import { useEffect, useMemo, useState } from 'react'
import { usePathname } from 'next/navigation'
import { VoiceWidget } from '@caistech/elevenlabs-convai/react'
import { OWN_YOUR_STACK_AGENT_ID, hasOwnYourStackAgent } from '@/voice.config'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

const GREETING: ChatMessage = {
  role: 'assistant',
  content:
    "Hi — I'm Morgan. Ask me anything about the course, or tell me which builder you're on and we'll start there.",
}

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
 * Two ways in, one set of rules: the voice widget for a live call, and a text thread that runs the
 * same course prompt and tools server-side. The text path is not a message queue — Morgan answers
 * there, and can pass a checkpoint there, because a founder without a working microphone must
 * still be able to finish.
 */
export function CourseVoiceProvider() {
  const [thread, setThread] = useState<ChatMessage[]>([GREETING])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const pathname = usePathname()

  // The thread survives a reload as well as navigation. Session-scoped, so it dies with the tab.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('oys-coach-thread')
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) setThread(parsed)
    } catch {
      // A private window or blocked storage simply means no resume.
    }
  }, [])

  useEffect(() => {
    try {
      sessionStorage.setItem('oys-coach-thread', JSON.stringify(thread))
    } catch {
      // See above.
    }
  }, [thread])

  const clientTools = useMemo(
    () => ({
      get_progress: () => callTool('get_progress'),
      get_module: (args: Record<string, unknown>) => callTool('get_module', args),
      next_module: () => callTool('next_module'),
      get_scaffold_inventory: () => callTool('get_scaffold_inventory'),
      get_repo_context: () => callTool('get_repo_context'),
      record_answer: (args: Record<string, unknown>) => callTool('record_answer', args),
      pass_checkpoint: (args: Record<string, unknown>) => callTool('pass_checkpoint', args),
    }),
    []
  )

  async function sendText(text: string): Promise<void> {
    const trimmed = text.trim()
    if (!trimmed || sending) return

    const history = thread
    setThread((prev) => [...prev, { role: 'user', content: trimmed }])
    setInput('')
    setSending(true)

    try {
      const res = await fetch('/api/own-your-stack/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, history }),
      })
      const data = (await res.json().catch(() => null)) as { reply?: string } | null

      setThread((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            typeof data?.reply === 'string' && data.reply.trim()
              ? data.reply
              : 'I could not answer just now. Try again in a moment.',
        },
      ])
    } catch {
      setThread((prev) => [
        ...prev,
        { role: 'assistant', content: 'I could not reach the coach just now. Try again in a moment.' },
      ])
    } finally {
      setSending(false)
    }
  }

  // Settings is account configuration, not a session — Morgan would fill the whole phone screen
  // for no purpose there.
  if (!hasOwnYourStackAgent() || pathname?.startsWith('/own-your-stack/settings')) return null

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
        onTextFallbackSubmit={(text: string) => {
          void sendText(text)
        }}
      />

      <div className="mt-4 border-t border-gray-border pt-4">
        <p className="text-sm font-medium">Or type to Morgan</p>

        <div className="mt-2 max-h-[170px] space-y-3 overflow-y-auto sm:max-h-[280px]" aria-live="polite">
          {thread.map((message, index) => (
            <p
              key={index}
              className={`text-sm leading-relaxed ${message.role === 'user' ? 'text-white' : 'text-gray-light'}`}
            >
              <span className="font-medium">{message.role === 'user' ? 'You' : 'Morgan'}: </span>
              {message.content}
            </p>
          ))}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            void sendText(input)
          }}
          className="mt-3 flex gap-2"
        >
          <label htmlFor="coach-text" className="sr-only">
            Type your question
          </label>
          <input
            id="coach-text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Type your question"
            className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-gray-border bg-black px-3 text-base text-white outline-none focus:border-accent"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="min-h-[44px] rounded-lg bg-accent px-4 text-sm font-bold text-black transition-colors hover:bg-white disabled:opacity-50"
          >
            {sending ? '…' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  )
}
