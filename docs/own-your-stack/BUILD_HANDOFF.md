# Own Your Stack — build handoff

**Date:** 10 December 2026
**Status:** decisions locked; nothing built yet. This document is the complete brief for the build session.
**Host:** Corporate-AI-Solutions app (this repo) for the beta. Extractable later.
**Distributor:** Prelabz as the proxy distributor; CAS runs the platform.
**First student:** Adrian (Earnist).

---

## 1. What the product is

A guided migration off platform-locked builders (Emergent, Lovable, Base44, Bolt) to an owned stack: GitHub + a coding harness + a deploy target the founder controls.

**Promise:** in five modules, you own the repo, the harness and the deploy — and you can change your own code without re-prompting a builder.

**Who it is for:** a founder who has customers, a domain, or contracts on a builder and has hit the ceiling — one-way exports, credits, no PR review, locked secrets, no data portability.

---

## 2. Design law: voice-first

**Voice is the interface. Forms are a fallback, never the primary path. No PDFs as the deliverable.**

- The course is a **voice coach** in the Kira/Aria/Morgan shape, mounted in the shared course layout and present across modules.
- The intake is a **conversation**, not a form. The agent asks, records structured answers through client tools, and adapts.
- The text fallback is **conversational text**, not a form. It is the shared widget's own, offered after the connection stall, usable end-to-end without a mic.
- Deliverables are **live pages** — progress, migration report, next actions — never PDFs.

**The UI shape is fixed by the shared widget; do not fork it.** `@caistech/elevenlabs-convai/react`'s `VoiceWidget` renders: avatar on top (`avatarUrl`), scrolling transcript of every turn (`transcript`, `aria-live`, pinned, copy-as-text), Begin/mic control, and a text input that also appears automatically after the stall. Per vertical only `avatarUrl`, name/theme, the agent's voice ID, the prompt and the tools change.

**The enriched dataset is a first-class output:** structured answers with provenance (`voice` / `text`) and confidence, transcripts under consent, stage timings and drop-off, and the questions the course does not yet answer. That dataset is what tunes wave two and what a distributor sells.

---

## 3. The five modules

1. **Get the code out.** Export from the builder; make GitHub the source of truth; first PR.
2. **Own the environment.** Local repo, harness install, accounts, model config (Claude primary, backup model).
3. **Make the assistant safe.** Repo guide, permission guardrails, branch/PR workflow, "never push to main".
4. **Work the loop.** Branch → edit → test → review → merge; CI as the gate.
5. **Own the runtime.** Deploy target, secrets, data, domain cutover, rollback.

Each module: a spoken intro from the coach, one artefact the student produces, and a checkpoint the coach verifies by **pulling progress** — never by asking "did you do it?".

---

## 4. Architecture (inside this repo, extractable)

```
src/app/own-your-stack/
  layout.tsx                 # metadata + CourseVoiceProvider (persists across navigation)
  page.tsx                   # landing: promise, who, curriculum, beta CTA
  modules/page.tsx           # five modules
  modules/[slug]/page.tsx    # module content + checkpoint
  progress/page.tsx          # student progress (auth-gated)
src/components/own-your-stack/
  CourseVoiceProvider.tsx    # client component wrapping VoiceWidget (Morgan for beta)
  ModuleCard.tsx
  ProgressChecklist.tsx
src/lib/own-your-stack/
  content.ts                 # the five modules (static, typed)
  tools.ts                   # course tool implementations (Supabase client passed in)
  session.ts                 # session-init binding (conversation id -> student)
src/app/api/own-your-stack/
  session/route.ts           # POST conversationId, binds to the verified student
  tools/route.ts             # agent tools; secret-checked; identity server-derived
  apply/route.ts             # beta application (conversational data already captured; fallback only)
supabase/migrations/
  20261210000000_own_your_stack.sql
```

**Extraction seam:** everything under the `own-your-stack` paths, every table prefixed `course_`, and the distributor identity as config data. Extract to its own repo when the first paid cohort, a second distributor, or a second brand appears — not before.

---

## 5. Voice wiring (copy the working pattern)

`src/components/admin/VoiceCoach.tsx` is the in-repo reference. Its usage:

```tsx
<VoiceWidget
  agentId={COACH_AGENT_ID}
  mode="interview"
  placement="inline"          // avatar on top, transcript, Begin — the shape
  timeZone="Australia/Perth"  // the tenant's day, not the viewer's
  title="…"
  textFallback
  textInput
  clientTools={clientTools}
  onReady={(controls) => { /* sendUserMessage / sendContextualUpdate */ }}
  onConnect={async (conversationId) => { /* POST /session to bind identity */ }}
/>
```

For the course:

- **Agent:** add `OWN_YOUR_STACK_AGENT_ID` to `src/voice.config.ts` (env `NEXT_PUBLIC_ELEVENLABS_AGENT_OWN_YOUR_STACK`, baked fallback once provisioned). For the beta, falling back to `COACH_AGENT_ID` is acceptable only if the prompt is configurable; a dedicated agent is preferred because the prompt and tools differ.
- **Persona:** Morgan for beta (CAS canonical); Aria later as a branded config. Same engine, different voice/name/avatar.
- **Mount:** `CourseVoiceProvider` in `src/app/own-your-stack/layout.tsx`, `placement="inline"`. The widget owns its connection and exposes no session handle — a page-level mount dies on navigation.
- **Identity:** the widget never sends an identity the agent relays to tools. `onConnect` posts the conversation id to `/api/own-your-stack/session`, which binds it to the verified student server-side.
- **Tools (client tools):** `record_answer({field,value})`, `get_progress()`, `get_module({slug})`, `next_module()`, `book_help()`, `email_module({slug})`. Implement them in `CourseVoiceProvider` calling the cookie-authed routes, exactly as `VoiceCoach` does.
- **Limits:** 1200s cap; browser-side wrap-up warning (the agent has no clock); text fallback; HMAC on the post-call webhook.

---

## 6. Data model (`course_` prefix, RLS on)

| Table | Purpose |
|---|---|
| `course_students` | user id, platform, stack, cohort, status, beta window |
| `course_sessions` | conversation id, agent, stage, duration, outcome |
| `course_answers` | field, value, provenance (`voice`/`text`), confidence, asked_at |
| `course_progress` | module state: started, artefact link, checkpoint passed, next action |
| `course_events` | drop-off, questions asked, blockers named |

- RLS: a student reads/writes only their own rows; the tool route uses the service role after resolving the student from the session.
- Raw transcripts stay in our Supabase under consent; Mnemo gets only distilled, non-PII conclusions (per `DATA_STANDARD`).
- Every answer carries provenance; an answer with no provenance is a bug.

---

## 7. Reuse map — no greenfield

| Need | Use |
|---|---|
| Auth | `@caistech/corporate-components` `AuthForm` + CAS `/auth/callback` |
| Voice engine | `@caistech/elevenlabs-convai` + `VoiceWidget` (`/react`) |
| Structured interview | client tools on the coach; `@caistech/discovery-agent` only for a disposable extraction flow |
| Beta window / caps | `@caistech/beta-gate` |
| Email | `@caistech/email-send` + `@caistech/email-compliance` |
| Attribution | `@caistech/attribution` |
| Admin | CAS `src/components/admin`, `/admin` patterns |
| Page chrome | CAS components (`corporate-components`: explanatory header, layout) |
| Bug reporting | `@caistech/sayfix-embed` in the course layout, per standard |

New code: the route group, the `course_*` tables, the coach tools, the content. No new auth, voice, email or admin stack.

---

## 8. Business framing

- **Lane:** studio-in-residence (lane 2) for the beta; distributor-distributed when it monetises. Not direct-to-founder as a product (Rule 15).
- **Distributor:** Prelabz as proxy. Distributor identity is config, never hardcoded, so a second distributor is a row.
- **Extraction:** own repo when the first paid cohort, a second distributor or a second brand appears.
- **Price:** not set for beta. Do not display a price or trial term before the Stripe config exists (`@caistech/portfolio-gate` offer-claims check).

---

## 9. Regulatory (voice-first raises these)

- **Voice consent (I3):** the ElevenLabs vendor modal applies; the privacy policy must name recording/transcription and the processors. Reconcile product copy with the modal.
- **Privacy/terms (I1/I2):** real `/privacy` and `/terms`; no placeholders. CAS entity/ABN now; the distributor's when Prelabz fronts it.
- **Retention:** state how long transcripts and answers are kept; offer deletion.
- **Sender identity:** CAS now; distributor identity later.

---

## 10. Build order (phases)

**Phase 1 — skeleton (this session's successor):**
1. Route group + layout + landing + the five module pages (static content).
2. `CourseVoiceProvider` with `VoiceWidget` (inline, Morgan/coach agent), transcript, text fallback.
3. `20261210000000_own_your_stack.sql` with the five tables + RLS.
4. `/api/own-your-stack/session` binding; tool route scaffold with secret check and server-derived identity.
5. Progress page + `ProgressChecklist` (auth-gated).

**Phase 2:** tools wired end-to-end (`record_answer`, `get_progress`, `get_module`, `next_module`), module checkpoints, `beta-gate` window.
**Phase 3:** emails (receipt, module nudges), admin list, attribution.
**Phase 4:** `/voice-auditor` + naive-tester pass at 375px and 1440px; text-only run; then Adrian starts.

---

## 11. Acceptance checks

- Text-only path completes the whole intake without a mic.
- The transcript shows every turn, including typed ones.
- Refreshing or navigating between modules does not drop the session.
- The coach pulls progress; it never asks the student to confirm a step it can read.
- No price is displayed before Stripe config exists.
- `npm run typecheck` and `npm run build` pass; RLS verified on all five tables.
- 375px and 1440px both complete the primary action.

---

## 12. Open decisions (for the operator)

1. Dedicated agent now, or fallback to the coach agent for beta?
2. Persona: Morgan now, Aria later — confirm.
3. Beta terms: free / nominal / case-study consent wording.
4. Privacy/terms copy approval before the first student.

---

## 13. New-session kickoff prompt

```
Read docs/own-your-stack/BUILD_HANDOFF.md in full before doing anything.

Build Phase 1 as a single PR:
- the route group src/app/own-your-stack (layout, landing, modules, progress)
- src/components/own-your-stack/CourseVoiceProvider.tsx using @caistech/elevenlabs-convai/react VoiceWidget (placement="inline", transcript, textFallback, textInput) mounted in the layout
- the content file for the five modules
- supabase/migrations/20261210000000_own_your_stack.sql with the five course_ tables and RLS
- api/own-your-stack/session and a tools route scaffold

Rules:
- Reuse existing modules per the reuse map. Do not fork VoiceWidget. Do not build auth, email or admin.
- Do not touch files outside src/app/own-your-stack, src/components/own-your-stack, src/lib/own-your-stack, src/voice.config.ts and the migration.
- Voice-first; no form-first intake; no PDFs.
- Run typecheck and build; report exactly what was run and what was not.
- Open a PR; do not merge.
```

---

## 14. Reference documents

- `docs/VOICE_COACH_PLAN.md` — the existing coach plan.
- `src/components/admin/VoiceCoach.tsx` — the working Kira-shape implementation in this app.
- `src/voice.config.ts` — agent IDs.
- `cais-shared-services/PRODUCT_STANDARDS.md` §6 (voice) and `VOICE_SESSION_LIFECYCLE.md`.
- `cais-shared-services/DATA_STANDARD.md` — where the enriched dataset lives.
- `cais-shared-services/REGULATORY_INCLUSIONS.md` — voice consent and legal surfaces.
