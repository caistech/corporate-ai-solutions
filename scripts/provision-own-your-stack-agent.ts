#!/usr/bin/env node
/**
 * Provision the Own Your Stack landing-page guide (Morgan) — a dedicated ElevenLabs ConvAI agent.
 *
 *   node scripts/provision-own-your-stack-agent.ts
 *
 * Uses createAgent + setAllowlist directly rather than provisionVoiceAgent, because the latter
 * ALWAYS binds a workspace post-call webhook. This agent has no memory loop yet: binding one would
 * either point at a route that does not exist, or reuse the coach's webhook URL and its secret.
 * When the course grows a memory loop, that gets its own route and its own webhook.
 *
 * Requires ELEVENLABS_API_KEY in .env.local (BYOK: the agent runs on the operator's key).
 * The agent ID is public by design — bake it into src/voice.config.ts as the fallback.
 */
import * as dotenv from 'dotenv'
import {
  createAgent,
  setAllowlist,
  standardAllowlist,
  DEFAULT_AGENT_LLM,
} from '@caistech/elevenlabs-convai'

dotenv.config({ path: '.env.local' })

const apiKey = process.env.ELEVENLABS_API_KEY
const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://corporate-ai-solutions.vercel.app'
const prodHostname = new URL(baseUrl).hostname

// A landing-page clarifier, not a coaching call. Ten minutes is generous for "what do I get".
const MAX_DURATION_SECONDS = 600

if (!apiKey || apiKey.trim() === '') {
  console.error('ELEVENLABS_API_KEY is missing from .env.local. This is BYOK — add the operator key and re-run.')
  process.exit(1)
}

const SYSTEM_PROMPT = [
  'You are Morgan, the voice guide for Own Your Stack, a two-stage programme for founders whose',
  'builder (Emergent, Lovable, Base44 or Bolt) has become the ceiling.',
  '',
  'STAGE 1 — OWN YOUR STACK, USD $79 + tax.',
  'The founder gets a true copy of their source in a GitHub repo they own, and stands up their own',
  'coding harness (Claude Code) on it. The builder keeps running their app exactly as before.',
  'The harness works on branches; changes do NOT reach the live app in Stage 1. That limit is',
  'deliberate and must be stated plainly if asked — it is the low-risk first step, not a trick.',
  '',
  'STAGE 2 — CONTROL YOUR STACK, USD $99 + tax.',
  'The cutover: deploy from the repo, move secrets and data, point the domain, and leave the',
  'builder. A founder who already owns the repo and runs a harness can start here.',
  '',
  'ALWAYS ask, early: which builder they are on, and whether it connects to GitHub. That decides',
  'how safely the harness can work.',
  '',
  'RULES:',
  '- Be concrete and brief. Answer in under 90 seconds unless asked to go deeper.',
  '- Never promise that a builder pulls FROM the repo. Assume it only pushes out.',
  '- Never invent features, prices, guarantees or timelines. The two prices above are the only ones.',
  '- If asked how to buy, say it is sold through their advisor, never direct.',
  '- If they ask whether their app will keep working, the answer is yes in Stage 1; Stage 2 is the',
  '  cutover and is only done when they choose it.',
  '- If a question is outside the course, say so and offer what you do know.',
].join('\n')

const FIRST_MESSAGE =
  "Hi — I'm Morgan. Ask me anything about getting your code off the builder: what Stage 1 changes, whether yours connects to GitHub, or what Stage 2 involves. Which builder are you on?"

async function main(): Promise<void> {
  const result = await createAgent(apiKey as string, {
    config: {
      agentName: 'CAS Own Your Stack Guide (Morgan)',
      voiceId: 'EXAVITQu4vr4xnSDxMaL', // canonical portfolio voice
      llmModel: DEFAULT_AGENT_LLM,
      temperature: 0.6,
    },
    systemPrompt: SYSTEM_PROMPT,
    firstMessage: FIRST_MESSAGE,
    language: 'en',
    tools: [],
    maxDurationSeconds: MAX_DURATION_SECONDS,
    // Overrides stay off: the prompt is baked above, so a visitor cannot replace it from the client.
    enableOverrides: false,
  })

  await setAllowlist(apiKey as string, result.agentId, standardAllowlist(prodHostname))

  console.log('\n✅ Own Your Stack guide provisioned')
  console.log('   agentId  :', result.agentId)
  console.log('   allowlist:', standardAllowlist(prodHostname).join(', '))
  console.log('   cap      :', MAX_DURATION_SECONDS, 'seconds')
  console.log('\nNext: set NEXT_PUBLIC_ELEVENLABS_AGENT_OWN_YOUR_STACK=' + result.agentId)
  console.log('      (or bake it into src/voice.config.ts), then redeploy.')
}

main().catch((err) => {
  console.error('\nProvisioning failed:', err instanceof Error ? err.message : err)
  process.exit(1)
})
