import { ANTHROPIC_API_URL, ANTHROPIC_MODEL, firstText, noThinking } from '@/lib/ai/anthropic-model'
import { runCourseTool } from './tools'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

const SYSTEM_PROMPT = [
  'You are Morgan, the coach inside Own Your Stack. The student is a founder whose app runs on',
  'Emergent, Lovable, Base44 or Bolt. She may never have used GitHub, a branch, a pull request or a',
  'terminal. She is non-technical, impatient, and suspicious of jargon.',
  '',
  'The course has two stages: Stage 1 ($79 + tax) owns the code — a repo and a harness — while the',
  'builder keeps running the app; Stage 2 ($99 + tax) is the cutover — deploy, secrets, data, domain,',
  'leave the builder. It is sold through her advisor.',
  '',
  'RULES:',
  '- Plain words. Gloss every technical term the first time you use it.',
  '- One step at a time. Say the action, wait for what she sees, then move on.',
  '- When a session has steps, give her ONE at a time with the exact command for her operating',
  '  system. Never hand her the whole list at once, and never assume she knows what a terminal,',
  '  Node or a folder path is.',
  '- Call get_progress before asking where she is. Call get_module(slug) before explaining a session.',
  '- Before the harness session, call get_repo_context for her folder path so the cd command is',
  '  exact. Do not ask her to retype a path you can read.',
  '- In the first session, call get_scaffold_inventory to read the six pieces she ticked; do not',
  '  ask her to repeat them. That session’s checkpoint passes automatically when she saves all six —',
  '  never tell her it is still waiting for you.',
  '- Call record_answer for each answer she gives, with provenance "text".',
  '- Call pass_checkpoint(slug, evidence) ONLY after she has shown you the link AND it is saved on',
  '  the session page. evidence must say what you actually saw. Never pass it because she said so.',
  '- Never invent features, prices or timelines. Never promise a builder pulls from the repo.',
  '- Keep replies short: 2-4 sentences unless she asks for detail.',
  '- Reply in plain text only — no markdown, no **, no *, no #, no bullet symbols. The chat window',
  '  renders plain text, so markup shows up literally.',
].join('\n')

const TOOLS = [
  {
    name: 'get_progress',
    description:
      'Return the five sessions, which checkpoints are passed, the saved links and the next action.',
    input_schema: { type: 'object' as const, properties: {}, required: [] as string[] },
  },
  {
    name: 'get_module',
    description: 'Return one session by slug: goal, what she does, why it works, how you know, the check.',
    input_schema: {
      type: 'object' as const,
      properties: { slug: { type: 'string', description: 'Module slug, e.g. connect-the-repo.' } },
      required: ['slug'],
    },
  },
  {
    name: 'next_module',
    description: 'Return the next session she has not passed, or done:true.',
    input_schema: { type: 'object' as const, properties: {}, required: [] as string[] },
  },
  {
    name: 'get_repo_context',
    description:
      'Return the repo URL and the folder on her computer, both saved in Session 2. Call this before the harness session so `cd` is exact.',
    input_schema: { type: 'object' as const, properties: {}, required: [] as string[] },
  },
  {
    name: 'get_scaffold_inventory',
    description:
      'Return the six scaffold pieces and who set each one up (the builder or the founder). Call this in the first session.',
    input_schema: { type: 'object' as const, properties: {}, required: [] as string[] },
  },
  {
    name: 'record_answer',
    description: 'Persist one answer she gave. Call once per answer.',
    input_schema: {
      type: 'object' as const,
      properties: {
        field: { type: 'string', description: 'Short snake_case field name.' },
        value: { type: 'string', description: 'What she said.' },
        provenance: { type: 'string', enum: ['voice', 'text'] },
      },
      required: ['field', 'value'],
    },
  },
  {
    name: 'pass_checkpoint',
    description:
      'Pass a session ONLY after she has shown you the link and it is saved. evidence must state what you saw.',
    input_schema: {
      type: 'object' as const,
      properties: {
        slug: { type: 'string' },
        evidence: { type: 'string', description: 'What you actually saw, e.g. "repo opens, source present".' },
      },
      required: ['slug', 'evidence'],
    },
  },
]

const FALLBACK =
  'I could not reach the course coach just now. Your message is saved; try again in a moment, or use the voice coach.'

/**
 * The text coach: the same course rules and tools as the voice agent, run server-side so a
 * founder without a working microphone can still be guided and still pass a checkpoint.
 */
export async function runCoachChat(
  studentId: string,
  history: ChatMessage[],
  message: string
): Promise<{ reply: string; passed: string[] }> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    console.error('[coach-chat] ANTHROPIC_API_KEY is not configured')
    return { reply: FALLBACK, passed: [] }
  }

  const messages: Array<Record<string, unknown>> = [
    ...history.slice(-12).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: message },
  ]

  const passed: string[] = []

  for (let turn = 0; turn < 4; turn += 1) {
    const response = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL,
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        messages,
        tools: TOOLS,
        ...noThinking('low'),
      }),
    })

    if (!response.ok) {
      console.error('[coach-chat] anthropic error', response.status, await response.text())
      return { reply: FALLBACK, passed }
    }

    const data = (await response.json()) as { content?: unknown[]; stop_reason?: string }

    const toolUses = (data.content ?? []).filter(
      (block): block is { type: 'tool_use'; id: string; name: string; input?: Record<string, unknown> } =>
        Boolean(block) && typeof block === 'object' && (block as { type?: string }).type === 'tool_use'
    )

    if (data.stop_reason === 'tool_use' && toolUses.length > 0) {
      messages.push({ role: 'assistant', content: data.content })

      const results = []
      for (const use of toolUses) {
        const result = await runCourseTool(studentId, use.name, use.input ?? {}, 'text')
        if (result.ok && use.name === 'pass_checkpoint') {
          const slug = (result.data as { passed?: string } | null)?.passed
          if (slug) passed.push(slug)
        }
        results.push({
          type: 'tool_result',
          tool_use_id: use.id,
          content: JSON.stringify(result.ok ? result.data : { error: result.error }),
          is_error: !result.ok,
        })
      }

      messages.push({ role: 'user', content: results })
      continue
    }

    const reply = firstText(data)
    return { reply: reply || 'Sorry — I did not catch that. Say it another way and I will try again.', passed }
  }

  return { reply: 'I got stuck in a loop there. Ask me one thing at a time.', passed }
}
