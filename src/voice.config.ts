// Voice agent configuration (canonical source for agent IDs in this app).
//
// Per the VOICE AI rule, agent IDs live here — not hand-set NEXT_PUBLIC_* scattered through
// components. Each ID resolves from its env var with a baked default filled in once the agent
// is provisioned (scripts/provision-cockpit-clarifier.ts). The ID is public by design (it ships
// in the client bundle; the ElevenLabs Security allowlist is what protects the workspace key),
// so baking the provisioned default here is safe and keeps the widget working without a Vercel
// env round-trip.

/**
 * The cockpit in-context clarifier agent (mounted on the /admin card-detail surface).
 * Provisioned via `npm run provision:clarifier`; that script prints the agent ID to paste in
 * as the fallback below (or set NEXT_PUBLIC_ELEVENLABS_AGENT_COCKPIT_CLARIFIER on Vercel).
 */
export const COCKPIT_CLARIFIER_AGENT_ID =
  process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_COCKPIT_CLARIFIER ||
  // Provisioned 2026-05-25 (scripts/provision-cockpit-clarifier.ts). Public by design — the
  // ElevenLabs Security allowlist (prod + *.vercel.app + localhost) is what guards the key.
  'agent_4401kse5r5xnf1camkn8w30qftym'

/** True once an agent ID is available, so surfaces can hide the voice affordance until then. */
export const hasCockpitClarifier = (): boolean => COCKPIT_CLARIFIER_AGENT_ID.trim().length > 0

/**
 * The voice onboarding coach (Morgan) — the /admin/pipeline/new-ideas intake walk.
 * Provisioned via `node scripts/provision-coach-agent.ts` (set NEXT_PUBLIC_ELEVENLABS_AGENT_COACH
 * on Vercel, or use the baked default). Public by design — the Security allowlist guards the key.
 */
export const COACH_AGENT_ID =
  process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_COACH ||
  // Provisioned 2026-06-06 (scripts/provision-coach-agent.ts).
  'agent_7501ktddb89pegn961axee9rrpsy'

/** True once the coach agent ID is available. */
export const hasCoachAgent = (): boolean => COACH_AGENT_ID.trim().length > 0

/**
 * The Own Your Stack landing-page guide.
 *
 * No dedicated agent is provisioned yet, so this falls back to Morgan (COACH_AGENT_ID) with an
 * Own Your Stack prompt override on the widget. A dedicated agent is preferred — the prompt and
 * tools differ — and should be provisioned with `NEXT_PUBLIC_ELEVENLABS_AGENT_OWN_YOUR_STACK`
 * before the course ships. Public by design, like the others.
 */
export const OWN_YOUR_STACK_AGENT_ID =
  process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_OWN_YOUR_STACK || COACH_AGENT_ID

/** True once the Own Your Stack agent ID is available. */
export const hasOwnYourStackAgent = (): boolean => OWN_YOUR_STACK_AGENT_ID.trim().length > 0
