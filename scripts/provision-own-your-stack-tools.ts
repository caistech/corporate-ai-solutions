#!/usr/bin/env node
/**
 * Attach the course client tools to the Own Your Stack agent.
 *
 *   node scripts/provision-own-your-stack-tools.ts
 *
 * The widget supplies these tools' implementations (CourseVoiceProvider); ElevenLabs needs their
 * schemas on the agent, or the agent never calls them. Client tools are created directly — the
 * hub's ensureWorkspaceTools filters to webhook-only and would drop them (same reason as the coach).
 *
 * Idempotent: an existing client tool with the same name is reused.
 */
import * as dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

const API = 'https://api.elevenlabs.io/v1/convai'
const apiKey = process.env.ELEVENLABS_API_KEY
const agentId =
  process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_OWN_YOUR_STACK || 'agent_6701m9epkn7df9s99czp3vczgpzh'

if (!apiKey || apiKey.trim() === '') {
  console.error('ELEVENLABS_API_KEY is missing from .env.local.')
  process.exit(1)
}

const TOOLS = [
  {
    name: 'get_progress',
    description:
      "Return the student's progress across the five sessions: which checkpoints are passed, the " +
      'artefact links, and the next action. Call this at the start of a session and before asking ' +
      'where they are — never make them tell you something you can read.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_module',
    description:
      'Return one session by slug: the goal, what the student does, why it works, how the coach ' +
      'knows, and the check. Use the slug from get_progress.',
    parameters: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'The module slug, e.g. connect-the-repo.' },
      },
      required: ['slug'],
    },
  },
  {
    name: 'next_module',
    description:
      'Return the next session the student has not passed, or done:true when all five are passed.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_repo_context',
    description:
      'Return the repo URL and the folder on her computer, both saved in Session 2. Call this ' +
      'before the harness session so the cd command is exact.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_scaffold_inventory',
    description:
      'Return the six scaffold pieces (sign-in, database, file storage, environment variables, ' +
      'deploy, domain) and who set each one up — the builder or the founder. Call this in the first ' +
      'session, before discussing them, so she never has to repeat what she ticked.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'record_answer',
    description:
      'Persist one answer the student has given. Call once per answer. `field` is a short ' +
      'snake_case name (builder, github_experience, os, terminal_experience, pain); `value` is what ' +
      'they said; `provenance` is voice or text.',
    parameters: {
      type: 'object',
      properties: {
        field: { type: 'string', description: 'Short snake_case field name.' },
        value: { type: 'string', description: 'What the student said.' },
        provenance: {
          type: 'string',
          enum: ['voice', 'text'],
          description: 'How they answered. Typed answers are text.',
        },
      },
      required: ['field', 'value'],
    },
  },
  {
    name: 'pass_checkpoint',
    description:
      "Pass a session's checkpoint ONLY after the student has shown you the artefact and you have " +
      "checked it against that session's check. `evidence` must state what you actually saw — the " +
      'repo, branch, pull request or live URL. Never pass it because they said they did it.',
    parameters: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'The module slug being passed.' },
        evidence: {
          type: 'string',
          description: 'What you actually saw, e.g. "repo opens, source files present, build ran".',
        },
      },
      required: ['slug', 'evidence'],
    },
  },
]

const TOOLS_SECTION = [
  '',
  'TOOLS — use them; never ask the student for something you can read.',
  '- Call get_progress at the start of every session, and before asking where they are.',
  '- Call get_module(slug) before explaining a session.',
  '- Call next_module when a checkpoint is passed, or to decide what is next.',
  '- Call record_answer for every answer they give (builder, github_experience, os,',
  '  terminal_experience, pain), with provenance voice or text.',
  '- Call pass_checkpoint(slug, evidence) ONLY after they have shown you the artefact and it',
  "  matches the session's check. evidence must name what you saw. Never pass it because they",
  '  said they did it.',
].join('\n')

interface ToolListItem {
  id?: string
  tool_config?: { name?: string; type?: string }
}

async function main(): Promise<void> {
  const authHeader = { 'xi-api-key': apiKey as string }
  const jsonHeader = { 'xi-api-key': apiKey as string, 'Content-Type': 'application/json' }

  const listRes = await fetch(`${API}/tools`, { headers: authHeader })
  const existing: ToolListItem[] = listRes.ok ? ((await listRes.json()).tools ?? []) : []

  const toolIds: string[] = []
  for (const t of TOOLS) {
    const match = existing.find(
      (e) => e.tool_config?.name === t.name && e.tool_config?.type === 'client'
    )
    if (match?.id) {
      console.log(`reuse  ${t.name} -> ${match.id}`)
      toolIds.push(match.id)
      continue
    }

    const res = await fetch(`${API}/tools`, {
      method: 'POST',
      headers: jsonHeader,
      body: JSON.stringify({
        tool_config: {
          type: 'client',
          name: t.name,
          description: t.description,
          expects_response: true,
          response_timeout_secs: 20,
          parameters: t.parameters,
        },
      }),
    })
    const text = await res.text()
    if (!res.ok) throw new Error(`create failed for ${t.name}: ${res.status}\n${text}`)
    const created = JSON.parse(text)
    const id = created.id ?? created.tool_id
    if (!id) throw new Error(`no id returned for ${t.name}: ${text}`)
    console.log(`create ${t.name} -> ${id}`)
    toolIds.push(id)
  }

  const agent = await (await fetch(`${API}/agents/${agentId}`, { headers: authHeader })).json()
  const currentPrompt = agent?.conversation_config?.agent?.prompt ?? {}
  const { tools: _deprecatedInlineTools, ...promptNoTools } = currentPrompt
  void _deprecatedInlineTools

  const prompt: string = currentPrompt.prompt ?? ''
  const nextPrompt = prompt.includes('TOOLS —') ? prompt : `${prompt}\n${TOOLS_SECTION}`

  const patchRes = await fetch(`${API}/agents/${agentId}`, {
    method: 'PATCH',
    headers: jsonHeader,
    body: JSON.stringify({
      conversation_config: {
        agent: {
          prompt: { ...promptNoTools, prompt: nextPrompt, tool_ids: toolIds },
        },
      },
    }),
  })
  if (!patchRes.ok) throw new Error(`agent patch failed: ${patchRes.status}\n${await patchRes.text()}`)

  const verify = await (await fetch(`${API}/agents/${agentId}`, { headers: authHeader })).json()
  const bound: string[] = verify?.conversation_config?.agent?.prompt?.tool_ids ?? []
  const missing = toolIds.filter((id) => !bound.includes(id))

  console.log('\n✅ Own Your Stack tools attached')
  console.log('   agent :', agentId)
  console.log('   tools :', toolIds.join(', '))
  console.log('   bound :', bound.length, 'tool_ids on the live agent')
  if (missing.length > 0) {
    throw new Error(`verification failed — not bound: ${missing.join(', ')}`)
  }
  console.log('   prompt:', nextPrompt.includes('TOOLS —') ? 'carries the tool guidance' : 'MISSING')
}

main().catch((err) => {
  console.error('\nTool provisioning failed:', err instanceof Error ? err.message : err)
  process.exit(1)
})
