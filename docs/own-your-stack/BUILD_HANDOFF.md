# Own Your Stack — build handoff

**Date:** 10 December 2026 (revised)
**Status:** decisions locked; nothing built yet. This document is the complete brief for the build session.
**Host:** Corporate-AI-Solutions app (this repo) for v1. Extractable later.
**Distributor:** PreLabz, and any distributor after them. **We onboard the distributor. The distributor onboards their own founder clients.** The operator never onboards a founder.
**First student:** Adrian (Earnist), free beta seat.

---

## 0. Status — built and live (2026-12-10)

Everything below is now built and deployed. Where the plan and the build disagree, **this section wins**:

- **Six sessions, live** at `/own-your-stack`. The first is the **scaffold inventory**: six standard questions (sign-in, database, file storage, environment variables, deploy, domain), each ticked **The builder** or **Me**. The answers are six `course_answers` rows, read by the coach through `get_scaffold_inventory`.
- **Morgan sits at the top of the page, full-width** — the Kira shape — with the session content beneath her, not a side panel.
- **The text coach is real.** `/api/own-your-stack/chat` runs the same course prompt and tools server-side through Anthropic; `pass_checkpoint` refuses unless an artefact (link or list) is already saved. The widget's fallback and the "Or type to Morgan" thread both use it.
- **Sign-in lands on `/own-your-stack/modules`.** Settings, sign-out, the Stage 2 lock and the mobile fixes are live.
- **The buy path is advisor-led now.** Both CTAs name the product and land on a product-aware `/contact` that states the product, stage and price. **Direct GBTA checkout is the next build**, at price parity.
- **The distributor portal and Stripe Connect code are built** (#46). The **setup is deferred**: Connect enabled on the CAS account, the Connect webhook + `STRIPE_CONNECT_WEBHOOK_SECRET`, and Stripe Tax on each distributor's account.
- **Remaining hardening:** the landing clarifier and the in-course coach currently share one public agent ID; the authenticated, signed-URL coach with server-side memory is the step that closes that gap.

---

## 1. What the product is

A one-off **transition** product for a founder whose builder platform has become friction:

> *You're on this platform. It was great to start. It is now creating friction — buy this and get on your own stack.*

**Promise, in two stages:**
- **Stage 1 — own the code, keep the platform.** You own a true copy of the source and run your own harness, while the builder keeps serving your app exactly as it does now. **Assume the builder does not pull from the repo**, so a repo change does not reach the live app yet — Stage 1 buys ownership and readiness, not delivery. A complete outcome on its own.
- **Stage 2 — make it live (or start here if you choose).** Merge the prepared work onto a `main` you control, deploy it, move the domain and the data, and stop depending on the builder.

Five modules in all. The order is deliberate: ownership first, cutover only when the founder is ready. Don't break his comfort in one go.

**Who it is for:** a founder with customers, a domain or contracts on a builder (Emergent, Lovable, Base44, Bolt) who has hit the ceiling — one-way exports, credits, no PR review, locked secrets, no data portability.

**Assume no prior knowledge — this is hand-holding, not a manual.** Adrian's first run proved it: a founder on a builder may never have used GitHub, a branch, a pull request or a terminal. The course is not a set of instructions to read; it is a person talking them through, one step at a time, in plain words, checking each step before moving on. Never use a term without a plain-language gloss at first use, and ask before assuming. The measure is not "did they read it" — it is "did they get to the result with someone beside them". Teach only the concept needed for the next click; this is a migration, not a course in programming.

**Commercial shape:** two one-off purchases, each in USD + tax, each split **50/50** between GBTA and the distributor on the ex-tax amount:

| Product | Stage | Price | What it buys |
|---|---|---|---|
| **Own Your Stack** | 1 | **USD$79 + tax** | The repo and the harness; the builder keeps running the app |
| **Control Your Stack** | 2 | **USD$99 + tax** | The deploy, secrets, data and domain; leave the builder |

Not a subscription. An ongoing-relationship ecosystem is a later, separate product and is out of scope here.

**The ladder is deliberate and must be honest.** Stage 1's limit — the builder still serves the app, so the harness's changes sit on branches — is the reason to buy Stage 2. Disclose it at the point of sale, show it at the Stage 1 exit, and name Control Your Stack there. Friction that drives the next step is a product ladder; friction the buyer discovers after paying is a broken promise.

---

## 2. Design law: voice-first

**Voice is the interface. Forms are a fallback, never the primary path. No PDFs as the deliverable.**

- The course is a **voice coach** in the Kira/Aria/Morgan shape, mounted in the shared course layout and present across modules.
- The intake is a **conversation**, not a form. The agent asks, records structured answers through client tools, and adapts.
- The text fallback is **conversational text**, not a form, and must work end-to-end without a microphone.
- Deliverables are **live pages** — progress, migration report, next actions — never PDFs.
- **The UI shape is fixed by the shared widget; do not fork it.** `@caistech/elevenlabs-convai/react`'s `VoiceWidget` renders the avatar (`avatarUrl`, `coachName`), the scrolling transcript (`transcript`, `aria-live`, pinned, copy-as-text), Begin/mic control, and a text box. Per vertical only the persona, voice id, prompt and tools change.
- **The enriched dataset is a first-class output:** structured answers with provenance (`voice` / `text`) and confidence, transcripts under consent, stage timings and drop-off, and the questions the course does not yet answer. It tunes wave two and seeds the later ecosystem.

---

## 3. Curriculum — author this before Phase 1

**As built, the content lives in `content.ts`.** `CURRICULUM.md` is the runbook that validated it and that tunes wave two. Six sessions, in order:

**Stage 1 — own the code, keep the platform:**

1. **Inventory the scaffold.** Six standard pieces — sign-in, database, file storage, environment variables, deploy, domain — each marked **the builder's** or **the founder's**. This is the checklist in the app; it is what makes Stage 2 legible.
2. **Connect the repo.** A GitHub repo the founder owns carries a true copy of the source; the builder keeps working. Record the sync direction — **assume the builder pushes out and does not pull**.
3. **Stand up the harness, and probe.** A coding agent on his machine, pointed at his repo; one change on a branch. Then **probe whether the code runs outside the builder** (clone, install, build, run locally). The outcome decides whether Stage 2 is a migration or a rebuild — record it.
4. **Make it safe.** Repo guide, guardrails, and a rule that the harness **never writes `main`** — the builder owns `main` until cutover.

**Stage 2 — make it live (or start here):**

5. **Work the loop.** Take ownership of `main`, merge the prepared branch, test, review, ship.
6. **Own the runtime.** Deploy target, secrets, data, domain cutover, rollback.

Because the default builder does not pull, the harness works on branches and its work is **preparation** until Stage 2. If a builder is found that pulls from the repo, the harness may write `main` and Stage 1 is stronger — verify, don't assume.

Each module must define, in `content.ts`:

- **Artefact** — the one thing the student produces.
- **Checkpoint** — what the coach verifies, by **pulling progress**, never by asking "did you do it?".
- **Voice minutes** — the budget for that module's conversation.

The per-module minute budgets must sum to within the per-purchase allowance (§8.6). Author the content against Adrian's actual platform and stack; do not invent it at build time.

---

## 4. Vocabulary — operator, distributor, founder

| Role | Who | Does | Never does |
|---|---|---|---|
| **Operator** | Dennis | Onboards distributors, sets the price, sees all | Onboards a founder |
| **Distributor** | PreLabz | Owns the founder relationship; invites founders; receives 50% | Sees another distributor's seats |
| **Founder** | e.g. Adrian / Earnist | Pays $79; gets access to the course | Sees the distributor portal |

This is the Kira two-portal shape, and the separation is the requirement, not a nicety.

---

## 5. Architecture

```
src/app/own-your-stack/
  layout.tsx                 # metadata + CourseVoiceProvider (persists across navigation)
  page.tsx                   # landing: promise, who, curriculum
  modules/page.tsx           # five modules
  modules/[slug]/page.tsx    # module content + checkpoint
  progress/page.tsx          # founder progress (entitlement-gated)
src/app/distributor/
  login/page.tsx             # distributor login (separate door)
  (panel)/layout.tsx         # auth gate + distributor check + PortalShell
  (panel)/page.tsx           # portfolio: price set, seats, invite a founder
  (panel)/actions.ts         # server actions (create checkout, invite)
src/app/admin/distributors/
  page.tsx                   # operator: list + invite distributors
  AddDistributorForm.tsx
  InviteDistributorForm.tsx
  actions.ts                 # create distributor + Stripe Express account + account link
src/app/api/own-your-stack/
  session/route.ts           # POST conversationId, binds to the verified founder
  tools/route.ts             # agent tools; secret-checked; identity server-derived
src/app/api/distributor-portal/
  checkout/route.ts          # create a Stripe Checkout Session for one founder
src/app/api/stripe/
  connect-webhook/route.ts   # checkout.session.completed → activate entitlement
src/components/own-your-stack/
  CourseVoiceProvider.tsx    # wraps the shared VoiceWidget
  ModuleCard.tsx
  ProgressChecklist.tsx
src/components/portal/
  PortalShell.tsx            # distributor chrome (Kira shape)
src/lib/own-your-stack/
  content.ts                 # the five modules (static, typed)
  pricing.ts                 # THE single price source
  tools.ts                   # course tools
  session.ts                 # conversation id -> founder binding
src/lib/distributor/
  auth.ts                    # currentUserIsDistributor()
  connect.ts                 # Stripe Connect helpers
supabase/migrations/
  20261210000000_own_your_stack.sql
```

**Extraction seam:** everything under the `own-your-stack` and `distributor` paths, every table prefixed `course_`, and the distributor identity and price as config data. Extract when the first paid cohort, a second distributor or a second brand appears.

---

## 6. Voice wiring — copy `VoiceCoach`, then fix these four things

`src/components/admin/VoiceCoach.tsx` is the in-repo reference: `mode="interview"`, `placement="inline"`, `transcript`, `textFallback`, `textInput`, `clientTools`, `onReady`, `onConnect`. Copy that usage, **and** correct the four deviations:

1. **Wire `onTextFallbackSubmit`.** `textFallback` only appears when voice can't run, and its submit goes to the *optional* `onTextFallbackSubmit` prop. VoiceCoach does not pass it, so the fallback box accepts text and clears with no handler — the swallowed-input bug documented in `TESTING_STANDARD.md` §2.2. The course's acceptance check ("text-only path completes the whole intake") depends on this handler. Decide what it does with no live session: at minimum, persist the answer and advance the checkpoint; do not clear silently.
2. **One voice widget per page.** The root layout mounts the legacy `<VoiceAgent />` globally. `/own-your-stack` now suppresses it inside `VoiceAgent.tsx` (implemented 2026-12-10) while keeping the marketing chrome. For `/distributor`, suppress the agent the same way or hide the whole marketing chrome — the course provider must be the only voice surface, or two sessions mount on top of each other and the cost doubles.
3. **Idle auto-end.** ElevenLabs bills connected time. The 1200s cap plus a wrap-up warning is not enough; add an inactivity timeout so a walked-away tab stops burning the founder's allowance.
4. **Identity is server-derived.** The widget never sends an identity the agent relays to tools. `onConnect` posts the conversation id; the session route resolves the founder server-side.

Also confirmed against the installed package types: `avatarUrl`, `coachName`, `transcript`, `onReady`, `textInput`, `textFallback`, `onTextFallbackSubmit`, `clientTools`, `onConnect` all exist. **Re-verify against the version installed on the build branch** — the reference file predates several minors.

**Agent and mount — the landing page is not the course.**

- **Two agents, not one — the target.** `OWN_YOUR_STACK_AGENT_ID` (`agent_6701m9epkn7df9s99czp3vczgpzh`, provisioned 2026-12-10) is the **public landing clarifier**. The target is a **separate, authenticated coach**: 1200s, the client tools, memory scoped by student, and access resolved server-side via `getSignedUrl`. Prefer `ensureUserAgent` per student. **Current status:** the landing and the course share this one public agent ID; the signed-URL coach is the remaining hardening step.
- **Same widget, different placement.** The landing page embeds `VoiceWidget` in one section. The course mounts `CourseVoiceProvider` in the course layout at the **top of the page, full-width** — the Kira shape — so the coach is the focal point of every session, not an accessory, and the conversation survives navigation. The widget owns its connection and exposes no session handle; a page-level mount dies on navigation.
- **The text coach is live.** `/api/own-your-stack/chat` runs the same course prompt and tools server-side through Anthropic, with the student resolved from the cookie. `pass_checkpoint` refuses unless a link or list is already saved, so it cannot be talked past. The widget's fallback and the "Or type to Morgan" thread both use it.
- **Tools on the agent:** `get_progress`, `get_module`, `next_module`, `get_scaffold_inventory`, `record_answer`, `pass_checkpoint` — six, provisioned via `scripts/provision-own-your-stack-tools.ts` and shared with the text coach through one executor.
- **Persona:** Morgan for beta (CAS canonical voice and avatar); Aria later as a branded config. Same engine, different prompt and tools.
- **The agent leads; the page is a workspace.** The coach conducts the intake ("what builder are you using?", "have you used GitHub?", "Mac or Windows?", "have you used a terminal?") and then drives every step: say the action in plain words, wait for the result, check it, move on. The module page is not a textbook — it shows where they are, the one next action, and the artefact once it exists. If the user is stuck, the coach offers to do it with them or to take the simplest path; it never dead-ends them. **The coach never announces a duration or a countdown** — the allowance is a safety cap with a spoken wrap-up and a resume, not a deadline, and no founder-facing surface shows a minute count.
- **Chrome changes inside the course.** The landing page is public marketing and keeps the CAS header/footer. Every authenticated course route carries the course's own nav — modules, progress, Settings, Sign Out (`PRODUCT_STANDARDS` §4) — and the marketing voice agent stays suppressed there.

---

## 7. Data model (`course_` prefix, RLS on every table)

| Table | Purpose |
|---|---|
| `course_students` | user id, platform, stack, cohort, status |
| `course_sessions` | conversation id, agent, stage, duration, outcome |
| `course_answers` | field, value, provenance (`voice`/`text`), confidence, asked_at |
| `course_progress` | stage (1 = own the code, 2 = leave the platform), module state: started, artefact link, checkpoint passed, next action |
| `course_events` | drop-off, questions asked, blockers named |
| `course_distributors` | name, owner_user_id, contact, `stripe_account_id`, `charges_enabled`, `payouts_enabled`, `share_bps`, status |
| `course_entitlements` | the commercial seat + settlement ledger (below) |

`course_entitlements` is the join between the distributor, the founder and the money. It must **snapshot the commercial terms** so a later price change never rewrites history:

```
id, distributor_id, email, student_user_id,
product: own | control,                                     -- one row per purchase
status: invited | paid | active | completed | refunded | revoked,
price_cents, currency, tax_basis, distributor_share_cents,  -- snapshot at grant
voice_minutes_allowance,
stripe_session_id, stripe_payment_intent_id,
invited_at, granted_at, refunded_at
```

**RLS.**
- A founder reads/writes only their own `course_*` rows, and reaches the course only with an entitlement.
- A distributor reads/writes entitlements where `distributor_id` is theirs, via a `SECURITY DEFINER` helper (`course_user_is_distributor_for(uuid)`) modelled on `@caistech/db-schema`'s `get_user_org_id`/`get_user_role` — plpgsql, to avoid RLS recursion (42P17).
- The operator reads all; tool and webhook routes use the service role only after resolving identity server-side.
- Every answer carries provenance; an answer with no provenance is a bug.

---

## 8. Distributor portal (the Kira shape)

### 8.1 Two portals, two doors

- **Operator:** `/admin/distributors` — invite a distributor, see Connect status and seats sold.
- **Distributor:** `/distributor/login` → `/distributor` — invite founders, see only their own seats and their share.
- The founder never sees either portal; they see `/own-your-stack`.

### 8.2 Operator side — `src/app/admin/distributors/`

Mirrors Kira's `app/admin/(panel)/distributors/`:

- List distributors with Connect status (`charges_enabled`, `payouts_enabled`), seats sold, revenue.
- **Invite a distributor:** create the `course_distributors` row, create a Stripe **Express** connected account, create an Account Link, email it. State the consequence before the click (`PRODUCT_STANDARDS` §9).
- Failure states are explicit: a distributor who has not completed Connect onboarding cannot invite founders, and the page says so rather than showing a button that fails.
- Add a **Distributors** item to `AdminNav`.

### 8.3 Distributor side — `src/app/distributor/`

Mirrors Kira's `app/distributor/(panel)/`:

- **Layout gate** (`(panel)/layout.tsx`): `getAuthUser()` → redirect to `/distributor/login`; `currentUserIsDistributor()` → redirect to a clear "not a distributor" surface; then `PortalShell` with nav and sign-out.
- **Explanatory header** at the top: what this is, what to do, why it matters (`PRODUCT_STANDARDS` §5).
- **The price set, shown plainly** (§8.5): retail, their share, our share, what's included.
- **Seats table:** founder email, status, granted date, share.
- **Invite a founder:** enter an email → creates an `invited` entitlement → creates a Stripe Checkout Session → emails the founder the pay link.
- **Connect banner:** until `payouts_enabled`, the page explains the pending Stripe onboarding and offers the Account Link. Nothing else is enabled.

### 8.4 The flow, end to end

1. Operator invites PreLabz → PreLabz accepts → completes Stripe Connect onboarding (KYC) → `payouts_enabled = true`.
2. PreLabz invites a founder (Adrian) → `course_entitlements` row `invited` + Checkout link.
3. Adrian pays $79 → Stripe splits automatically (§8.6) → `checkout.session.completed` webhook activates the entitlement.
4. Adrian receives access, signs in, lands in `/own-your-stack` with their allowance.
5. Later, from the locked Stage 2 surface, he buys Control Your Stack ($99); the same distributor's account receives the transfer and the entitlement activates.
6. **The operator never touches Adrian.**

### 8.5 The price set — one source

`src/lib/own-your-stack/pricing.ts` is the only place a number exists:

```
OYS_PLANS = {
  own:     { retailCents: 7900, distributorShareCents: 3950, voiceAllowanceMinutes: 90 },
  control: { retailCents: 9900, distributorShareCents: 4950, voiceAllowanceMinutes: 90 },
  currency: 'USD',
  taxBasis: 'excl',                // buyer pays the price + tax (see §8.6.1)
}
```

Every surface derives from it: the retailer page, the distributor portal, the Checkout Session, the entitlement snapshot. **No literal "$79" or "$99" anywhere.** Every displayed price shows its tax qualifier (`PRODUCT_STANDARDS` §9), derived from the currency record, never typed.

Each purchase is its own Checkout Session and its own `course_entitlements` row. A founder who owns Stage 1 buys Control Your Stack later from the locked Stage 2 surface; the upgrade routes through the **same distributor**, so the split and Rule 15 hold.

### 8.6 The money — Stripe Connect, automatic at payment

**Yes, Stripe automates this.** The model is **direct charges on the distributor's connected account** — **PreLabz is the merchant of record**.

- Each distributor gets a Stripe connected account (Express, with dashboard access for tax and refunds — or Standard if PreLabz wants to own it outright). `stripe_account_id` lives on `course_distributors`.
- The founder pays through a Checkout Session that `/api/distributor-portal/checkout` creates **on the distributor's account**:

```
stripe.checkout.sessions.create(
  {
    mode: 'payment',
    line_items: [{ price_data: { currency, product_data, unit_amount: plan.retailCents }, quantity: 1 }],
    payment_intent_data: { application_fee_amount: plan.distributorShareCents },
    automatic_tax: { enabled: true },
    customer_update: { address: 'auto' },
    metadata: { distributor_id, entitlement_id, plan },   // plan = 'own' | 'control'
  },
  { stripeAccount: distributor.stripe_account_id },   // the charge is ON PreLabz
)
```

- The founder's receipt, statement descriptor and brand are PreLabz's. Stripe deducts its processing fee from PreLabz's balance and posts the **application fee** — the platform's 50%, 3950c — to CAS. Tax never touches the platform.
- **Activation is on the webhook**, not the success page: a **Connect** endpoint (`connect: true`) receives `checkout.session.completed` from connected accounts; map `event.account` to the distributor, verify the metadata, claim on the event id (reuse `@caistech/subscription-billing`'s idempotency pattern), set the entitlement `active`, email access.
- **Refund/chargeback:** PreLabz bears them as merchant. The platform may issue `stripe.refunds.create({ payment_intent, refund_application_fee: true })` on their behalf; either way the entitlement goes `refunded` and access is revoked.
- **Who bears Stripe's processing fee:** PreLabz does. Their net on a $79 sale is ~$37.82 against the platform's $39.50 — a small asymmetry. If exact parity is wanted, set the application fee to 50% of the after-fee amount.
- **Price control:** we still create the session and take $79 from `pricing.ts`, but the connected account owns the price it can charge. The fixed-price commitment is technical (the portal is the only checkout path) plus contractual, not enforced by Stripe.
- **No shared Connect helper exists today.** `@caistech/subscription-billing` covers subscriptions, not one-off Connect splits; reuse its webhook idempotency, and if a second product needs the same split, extract a shared package rather than fork (R6).

**Prerequisites (operator actions before the build):** enable Connect on the CAS Stripe account; **PreLabz must enable Stripe Tax on their account and accept that tax registration and remittance are theirs**; decide the settlement currency. Until the connected account has `charges_enabled`, the checkout route cannot create a session.

### 8.6.1 Tax — PreLabz is the taxpayer

- **Stripe Tax calculates; it does not make anyone compliant.** With `automatic_tax: { enabled: true }` and `tax_behavior: 'exclusive'` on the line item, Stripe computes tax for the buyer's location and adds it to the charge. It does not register, file or remit, and coverage is not universal.
- **Because PreLabz is the merchant of record, the tax obligation is theirs.** They register where they are liable (AU GST, UK VAT, EU OSS, Canada, US states), they remit, and Stripe Tax must be enabled on *their* account. This is the real cost of the merchant-of-record choice and must be confirmed with PreLabz before the first seat. **If they will not carry it, the model has to switch back to destination charges and CAS becomes merchant.**
- **The split is structurally clean.** The application fee is a fixed `distributorShareCents` (3950), so tax is never shared and never touches the platform.
- **"Tax extra" vs consumer price-display law.** Showing "$79 + tax" is correct for B2B buyers, but is generally **not** permitted for consumer-facing prices in the EU, UK and Australia, where the tax-inclusive price must be displayed. Founders anywhere can be consumers, and the rule applies to the Checkout page *we* generate regardless of who is merchant. Suited to a B2B framing with a VAT-ID field (`tax_id_collection`); otherwise display inclusive and let the tax be extracted. Under a **fixed** fee, inclusive pricing in a high-VAT country falls on PreLabz, not on CAS. Confirm with advice before the first paid seat.
- **Currency and FX.** The charge is USD. PreLabz converts their USD revenue to their own payout currency; the platform's USD application fee converts to the CAS AUD account. Both conversion costs are accepted (operator decision, 2026-12-10).

### 8.7 Settlement

Because Stripe pays the distributor at the moment of payment, there is no monthly remittance to build. The entitlement ledger exists for **access and reconciliation**: seats granted × share = what Stripe should have transferred. A monthly reconciliation report in the operator view is enough for v1.

### 8.8 Kira reference map (read these, adapt the shape)

- `Kira/app/admin/(panel)/distributors/page.tsx`, `AddDistributorForm.tsx`, `InviteDistributorForm.tsx`, `DistributorActions.tsx`, `actions.ts`
- `Kira/app/distributor/(panel)/layout.tsx`, `page.tsx`, `actions.ts`, `CreateClientOrgForm.tsx`
- `Kira/app/distributor/login/page.tsx`
- `Kira/components/PortalShell.tsx`
- `Kira/lib/auth.ts` (`currentUserIsDistributor`), `Kira/lib/portal.ts` (`getAuthorisedPortals`)
- Kira's `distributor_portfolio` table and `auth_user_is_distributor_for`

**Adaptation:** Kira provisions a client *organisation* + invites an owner. A course seat is a *person*, so `course_entitlements` replaces `distributor_portfolio` and the org hierarchy. Same shape, lighter model.

---

## 9. Reuse map

| Need | Use | Status |
|---|---|---|
| Auth surface | `@caistech/corporate-components` `AuthForm` + CAS `/auth/callback` | installed |
| Voice engine | `@caistech/elevenlabs-convai` + `VoiceWidget` (`/react`) | installed (verify version) |
| Bug reporting | `@caistech/sayfix-embed` | **already global in root layout — do not add a second** |
| Page chrome | CAS components; explanatory header | installed |
| Admin | CAS `src/components/admin` + `AdminNav` | installed |
| Payments | Stripe SDK (already in CAS) + Connect | installed; Connect to enable |
| Email (access link, receipts) | `@caistech/email-send` + `@caistech/email-compliance` | **to install** |
| Beta window / caps | none — a per-purchase allowance, not `beta-gate` | n/a |
| Attribution | none — the distributor brings the founder | n/a |

New code: the course routes, the distributor portal, the operator page, the `course_*` tables, the Connect checkout + webhook, the tools, the content. No new auth, voice or admin stack.

---

## 10. Business framing

- **One-off, not recurring.** $79 retail, 50/50. No subscription, no billing spine in the app.
- **Two channels, one price.** **Advisor-led now:** the CTAs name the product and land on a product-aware `/contact`; PreLabz (and later others) holds the founder relationship and takes the 50% share. **Direct (GBTA) next:** a public checkout on the platform Stripe account, a platform webhook, and entitlements with the direct channel; GBTA is then the merchant of record and carries global tax (or uses an MoR). **Price parity is the constraint** — a direct price below a partner's kills the partner channel. Record the direct channel as a deliberate amendment to Rule 15 in `BUSINESS_MODEL.md`; GBTA is the direct channel, not a "distributor" in Rule 15's sense.
- **The ecosystem is later.** Any ongoing-relationship product is a separate build, seeded by this course's dataset. Do not build it now (`THIN_MVP_RUBRIC`: full experience, zero scale infrastructure).
- **Cost envelope.** Voice runs on our ElevenLabs key (~7.7c/min, billed on connected time). With the fixed application fee, CAS receives $39.50 (Own) and $49.50 (Control) on the ex-tax amount, before Connect fees and FX; PreLabz bears the processing fee as merchant. A ~90-minute allowance per purchase costs ~$7 in voice plus ~$2.5 in inference, so each stage holds ~60%+ contribution; a founder who buys both produces ~$89 to CAS against ~$13 of voice. The allowance is a hard cap per purchase (warn 80%, block 100%, R14).
- **Price display.** From the currency record, with its tax qualifier. Never a literal.

---

## 11. Regulatory (`REGULATORY_INCLUSIONS`)

- **Voice consent (I3):** the ElevenLabs vendor modal applies; the privacy policy must name recording, transcription and the processors. Reconcile product copy with the modal.
- **Privacy/terms (I1/I2):** real pages, no `REPLACE` markers. **Trigger A applies**: the founder is PreLabz's client, so the founder-facing surfaces carry **PreLabz's** entity and ABN, with CAS named as the platform. Confirm before the first paid seat.
- **Retention:** state how long transcripts and answers are kept; offer deletion.
- **Payments:** the Checkout page and receipt must name the merchant of record (decided by the charge model in §8.6) and show the tax qualifier.

---

## 12. Build order

**Built 2026-12-10:** Phase 1 (a and b) is done. The course, the text coach, the distributor portal and the Stripe Connect code are live. Remaining: the **Stripe setup** (Connect enabled, the Connect webhook + secret, Stripe Tax per distributor), the **direct GBTA checkout**, emails, and the **signed-URL coach**.

**Phase 0 — decisions and prerequisites (operator):** GST basis; settlement currency; enable Stripe Connect; author the curriculum (§3).

**Phase 1 — skeleton + portals:**
1. Course routes, layout, landing, five module pages.
2. `CourseVoiceProvider` with the shared widget; the four fixes in §6.
3. `20261210000000_own_your_stack.sql` with the seven tables + RLS.
4. Session route + tool route scaffold.
5. Operator `/admin/distributors` (invite + Connect onboarding).
6. Distributor `/distributor/login` + `/distributor` (portfolio, price set, invite a founder).
7. Checkout route + Connect webhook + entitlement activation.
8. Progress page + `ProgressChecklist` (entitlement-gated).

**Phase 2:** tools end-to-end (`record_answer`, `get_progress`, `get_module`, `next_module`, `book_help`, `email_module`), module checkpoints, allowance enforcement.

**Phase 3:** emails (access link, module nudges), operator reconciliation view.

**Phase 4:** `/voice-auditor` + naive-tester at 375px and 1440px, **both portals**, plus a text-only run. Then Adrian starts.

---

## 13. Acceptance checks

- **Sign-in lands on `/own-your-stack/modules`**, and the signed-in badge carries a direct "Go to your course" link.
- **Session 1 is six rows, each ticked The builder / Me**; all six are stored as `course_answers` and read by the coach via `get_scaffold_inventory`.
- **The text coach answers without a microphone**, and `pass_checkpoint` refuses unless a link or list is already saved.
- **Morgan sits at the top of the page, full-width** — the session content beneath her.
- **No horizontal clipping at 375px** on the course pages or the landing voice section.
- A founder who has **never used GitHub** completes Stage 1 guided entirely by the coach — no documentation to read, no assumed vocabulary.
- The coach asks the intake questions before the first action: builder, GitHub account, operating system, terminal experience.
- No term (repo, commit, branch, pull request, merge, CI, DNS) is used without a plain-language gloss at first use.
- No founder-facing surface shows a duration or a minute count; the course is described as step by step, with pause and resume.
- At a merge conflict, the coach stops the user before they accept-all and explains what each side is.
- Text-only path completes the whole intake without a mic, and typed answers are persisted — not swallowed.
- The transcript shows every turn, including typed ones.
- Navigating between modules does not drop the session.
- The coach pulls progress; it never asks the founder to confirm a step it can read.
- **Operator invites a distributor → the distributor completes Connect → `payouts_enabled` is true.**
- **Distributor invites a founder → the founder pays → the charge is created on the distributor's account, the 50% application fee posts to the platform, the receipt names PreLabz → the entitlement activates → the founder reaches the course.**
- **The operator never touches the founder.**
- A distributor sees only their own seats; another distributor's seats are invisible.
- A founder who completes Stage 1 and stops holds a true copy of the source and a working harness, with the builder still operating — a complete outcome, not an abandoned course.
- The exported code is **probed for running outside the builder**, and the outcome (runs / runs with dependencies / does not run) is recorded — this decides whether Stage 2 is a migration or a rebuild.
- A founder with no active entitlement cannot reach `/own-your-stack/progress`.
- A refund reverses both halves and revokes access.
- Stage 2 content is locked until a Control Your Stack entitlement exists, and the lock states its price and the reason.
- A founder who owns Stage 1 can buy Stage 2 from the locked surface, and the entitlement and the split route to the same distributor.
- Tax is computed on PreLabz's account and never appears in the platform's application fee.
- Every rendered price matches the tax-suffix pattern exactly once and comes from `pricing.ts`.
- `npm run typecheck` and `npm run build` pass; RLS verified on all seven tables.
- 375px and 1440px both complete the primary action in both portals.

---

## 14. Open decisions

1. **PreLabz confirms it will carry tax registration and remittance as merchant of record.** If not, switch to destination charges and CAS becomes merchant.
2. Tax display — "$79 + tax" (B2B) vs "$79 incl tax" (consumer-compliant in EU/UK/AU). Under a fixed fee, inclusive pricing in a high-VAT country falls on PreLabz. Counsel before the first paid seat.
3. **Direct channel — decided 2026-12-10:** advisor-led now, direct GBTA next. Price parity with partners; record the amendment in `BUSINESS_MODEL.md`. GBTA is the direct channel, not a distributor in Rule 15's sense.
4. **Stripe setup — deferred:** Connect enabled on the CAS account, the Connect webhook + `STRIPE_CONNECT_WEBHOOK_SECRET`, and Stripe Tax on each distributor's account.
5. **Signed-URL coach** — the landing and the course currently share one public agent ID; the authenticated coach with server-side memory closes that gap.
6. **Fee parity** — a fixed 3950c gives CAS ~$39.50 against PreLabz's ~$37.82 after processing. Adjust to 50% of after-fee if parity is wanted.
7. **Stage 1a vs 1b** — if ownership alone does not sell, Stage 1 must include a working self-deploy on a second URL. The probe decides whether that is possible.
8. **Rebuild risk** — if the exported code does not run outside the builder, Stage 2 is a rebuild: a different product and a different price. The promise must say so before anyone pays.
9. **Distributor share** — fixed at 50%, or per-distributor?

---

## 15. Kickoff prompt for the build session

```
Read docs/own-your-stack/BUILD_HANDOFF.md in full before doing anything.

Build Phase 1 as a single PR:
- src/app/own-your-stack (layout, landing, modules, progress)
- src/components/own-your-stack/CourseVoiceProvider.tsx using @caistech/elevenlabs-convai/react
  VoiceWidget (placement="inline", transcript, textFallback, textInput, onTextFallbackSubmit)
  mounted in the layout
- src/app/distributor (login + (panel)) and src/app/admin/distributors
- src/components/portal/PortalShell.tsx
- src/lib/own-your-stack (content, pricing, tools, session) and src/lib/distributor (auth, connect)
- src/app/api/own-your-stack (session, tools)
- src/app/api/distributor-portal/checkout and src/app/api/stripe/connect-webhook
- supabase/migrations/20261210000000_own_your_stack.sql (seven course_ tables + RLS)

Allowed edits outside the above:
- src/components/layout/SiteChrome.tsx (hide marketing chrome + legacy voice agent on
  /own-your-stack and /distributor)
- src/middleware.ts (gate /distributor, /api/distributor-portal, /own-your-stack)
- src/components/admin/AdminNav.tsx (Distributors item)
- src/voice.config.ts (agent id)

Rules:
- Reuse existing modules per the reuse map. Do not fork VoiceWidget. Do not build auth, email or
  admin from scratch.
- Voice-first; no form-first intake; no PDFs.
- Wire onTextFallbackSubmit; one voice widget per page.
- Price only from src/lib/own-your-stack/pricing.ts.
- Run typecheck and build; report exactly what was run and what was not.
- Open a PR; do not merge.
```

---

## 16. Reference documents

- `docs/VOICE_COACH_PLAN.md` — the existing coach plan.
- `src/components/admin/VoiceCoach.tsx` — the working Kira-shape implementation.
- `src/voice.config.ts` — agent IDs.
- `cais-shared-services/PRODUCT_STANDARDS.md` §4, §5, §6, §9 and `VOICE_SESSION_LIFECYCLE.md`.
- `cais-shared-services/DATA_STANDARD.md` — where the enriched dataset lives.
- `cais-shared-services/REGULATORY_INCLUSIONS.md` — voice consent, Trigger A, price display.
- `cais-shared-services/TESTING_STANDARD.md` §2.2, §2.6 — swallowed input and degraded success.
- `Kira/app/distributor/` and `Kira/app/admin/(panel)/distributors/` — the portal shape.
