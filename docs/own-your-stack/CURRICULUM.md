# Own Your Stack — curriculum and concierge runbook

**Date:** 10 December 2026
**Purpose:** get Adrian through the first run, and produce the feedback and measurements that `content.ts` is written from.
**Status:** run this **concierge** — no app required. The app automates what this proves.

---

## 0. Why concierge first

The build brief (`BUILD_HANDOFF.md`) says the curriculum must be authored before `content.ts` is written. The fastest way to author it is to **run it with Adrian by hand** this week: a call (or the existing coach agent) plus a shared document.

That gives, in days rather than weeks:

- the real **minutes per module**, which sets the voice allowance;
- **where founders actually stall** — almost certainly the harness install and the deploy, not the concepts;
- the **questions the course doesn't answer**, which are the next modules;
- a **price signal** from someone who has just done it.

The rubric's rule: prove the experience before building the infrastructure. A five-session concierge run is the floor; the app is the scale layer.

**Do not wait for:** the course route group, the distributor portal, Stripe, or the VoiceWidget layout. None of them change what Adrian does.

---

## 1. The shape: two stages, one course

The mistake to avoid is breaking a founder's comfort all at once. He already has a workflow he trusts. The first win is **ownership**, not abandonment.

### Stage 1 — Own the code, keep the platform

He keeps using the builder exactly as he does now. What changes is that the code now lives in **a GitHub repo he owns**, and he has **his own harness** that can read and change that repo.

- The builder still runs his app. Nothing about his day changes.
- He gains a second way to change the code: his own assistant, on his own machine, against his own repo.
- He could stop here and have received something real.

### Stage 2 — Leave the platform (or start here if he chooses)

Only when he is ready: deploy from his own repo, hold his own secrets and data, move the domain, and run the loop without the builder. A founder who already owns the repo and harness can start at Stage 2.

**Why this order:** Stage 1 removes the dependency without removing the tool. By the time Stage 2 arrives, the repo and harness are familiar, so the only new thing is the runtime.

---

## 2. How the run works

- **Format:** five sessions, 20–35 minutes each, by voice or typed. Typed is a first-class path — if a session is typed, note it.
- **Who:** the operator (or a coach agent) asks; Adrian produces the artefact live and pastes/opens it.
- **Time budget:** Stage 1 is ~75 minutes, Stage 2 ~70, plus a 15-minute debrief — 160 in all. This is the **measurement target** that becomes the product's allowance.
- **Stopping is allowed.** A founder who completes Stage 1 and stops has a complete outcome, not an abandoned course. Record where he stopped.
- **The written record:** one shared document per founder. Each module adds its artefact link and the answers. Adrian keeps it.
- **No links on the first contact; one question he can answer in a line.**

---

## 3. Session 0 — pre-flight (async, ~5 minutes)

One message, not a form:

> Which builder are you on (Emergent / Lovable / Base44 / Bolt / other), and does it connect to GitHub today?

Record: builder, whether a repo already exists, whether the builder connects to GitHub, and **which direction the sync runs**. That last fact decides Stage 1's workflow:

| Sync direction | What it means for Stage 1 |
|---|---|
| Builder **pulls from** the repo | Best case. The repo is the source of truth; the harness can edit it and the builder picks it up. |
| Builder **pushes to** the repo (one-way out) | The harness must work on **branches only**; a change to `main` may be overwritten on the builder's next sync. |
| **Two-way** | Workable, but merges are the risk; branches and PRs from day one. |
| **None** | Export once, push to a repo, and Stage 1 still works — but the builder and the repo will drift, so Stage 2 arrives sooner. |

Find this out before session 1. If he cannot get the source into a repo at all, Stage 1 is manual reconstruction and that is a different course and a different price.

---

## 4. Stage 1 — own the code (75 minutes)

### Module 1 — Connect the repo (20 min)

- **Goal:** the code is in a GitHub repo Adrian owns, and the builder still works.
- **Coach asks:** does the builder connect to GitHub; has he changed anything in the repo yet; what happens to his app if he does.
- **Artefact:** a repo he owns, connected to the builder (or an export pushed to it).
- **Checkpoint:** open the repo — the source is there. Then change one line in the repo (a README line is enough) and observe what the builder does: picks it up, overwrites it, or ignores it. **That observation is the deliverable.**
- **Failure mode:** a one-way push from the builder, so repo edits are clobbered. Not fatal — it just means the harness stays on branches until Stage 2.

### Module 2 — Stand up your own harness (30 min)

- **Goal:** a coding agent on his machine, pointed at his repo, that can read and change it.
- **Coach asks:** operating system; whether he has a model key; what he wants it to help with.
- **Artefact:** the harness installed; one change made **on a branch**, never `main`.
- **Checkpoint:** the harness answers a question about **his own** repo (e.g. "what does the home page render?"). An answer about another repo fails. The branch exists with the change, and his builder is unaffected.
- **Why a branch:** it protects him from whichever sync direction Module 1 discovered.
- **Failure mode:** install and key setup. This is the most likely stall for a non-technical founder; count the minutes and note the exact step.

### Module 3 — Make it safe (25 min)

- **Goal:** the assistant has a repo guide, guardrails, and a rule that it never pushes to `main`.
- **Coach asks:** what he is afraid the assistant will break; which files are off-limits.
- **Artefact:** a repo guide (`CLAUDE.md` / `AGENTS.md`) committed; the branch rule in place.
- **Checkpoint:** the guide names at least one of **his** off-limits paths — not generic boilerplate.
- **Failure mode:** a guide that would apply to any repo. That is not done.

**Stage 1 exit:** he owns the repo, runs his own harness, and his builder still works. A complete outcome.

---

## 5. Stage 2 — leave the platform (70 minutes, or start here)

### Module 4 — Work the loop (35 min)

- **Goal:** he can take an idea to merged code without the builder.
- **Coach asks:** one small real change he wants (a copy tweak, a broken link, a label).
- **Artefact:** branch → edit → test → review → merge, on that change.
- **Checkpoint:** the change is in `main`, and he can explain each step back to the coach.
- **Failure mode:** a change the assistant made that he cannot explain — the builder dependency again, one layer down.

### Module 5 — Own the runtime (35 min)

- **Goal:** it deploys from his repo, on his account, with his secrets, and he can roll back.
- **Coach asks:** where it runs now; what env vars exist; where the domain is registered.
- **Artefact:** a deploy from his repo; secrets set in the host, not in code; a rollback demonstrated.
- **Checkpoint:** the URL loads from the new deploy, and the rollback is **shown**, not described.
- **Failure mode:** the domain cutover. Split it into its own session if it runs long; a working deploy on a default URL beats a broken cutover.

**Stage 2 exit:** he can leave the builder. Nothing still depends on it.

---

## 6. Capture after every session (the dataset)

Five fields, under two minutes:

| Field | Why |
|---|---|
| **Stage and module** | Which part of the promise he reached — the stopping point matters. |
| **Confidence** 1–5 | Did the checkpoint land, or was it a pass he doesn't believe? |
| **Blocker** (free text) | The one thing that was confusing or didn't work. |
| **Unanswered question** | What the course should have told him and didn't. |
| **Minutes used + artefact URL** | The measurement and the evidence. |

Provenance on every answer: `voice` or `text`. An answer with no provenance is a bug, even in a concierge run. These map to `course_sessions`, `course_answers` and `course_events`.

---

## 7. The debrief (15 minutes, once, at the end)

Calibrated as one experienced operator giving candid feedback, not a testimonial:

1. Would you pay $79 for **Stage 1 alone**? What about both stages? What would make it not worth it?
2. What almost made you quit, and at which module?
3. What should be removed — which part was filler?
4. What did you have to figure out yourself that the course should have told you?
5. Who else do you know on a builder who is stuck the same way?

Question 1 is the pricing question that the two-stage shape creates. Question 5 is the distribution signal: if he cannot name anyone, the distributor thesis for this product is unproven.

---

## 8. Hypotheses to falsify

Written before the run, so the run can prove them wrong:

- **H1.** The builder's **sync direction** decides whether Stage 1 is safe. A push-only builder is the real constraint, not the concepts.
- **H2.** The harness install is where non-technical founders stall.
- **H3.** Deploy and secrets are the second stall.
- **H4.** Most founders **stop after Stage 1**. If so, Stage 1 is the product and Stage 2 is the upsell or the later ecosystem.
- **H5.** The written record is what he values, more than the code.
- **H6.** Stage 1 alone is worth the $79.

If H4 fires, the course is three modules, the price holds, and Stage 2 becomes the next product — which is a better business than a five-module course nobody finishes.

---

## 9. Exit criteria — when to build

Encode into `content.ts` only when:

- Adrian completed **at least Stage 1** and holds the artefacts;
- the real minutes are measured, and the total is inside the 180-minute allowance (or the allowance is revised);
- the debrief is written down;
- at least one hypothesis is confirmed or falsified — a run that changed nothing is a run that wasn't read.

Then the build session replaces the manual delivery with the shared `VoiceWidget` and the `course_*` tables, using this document as the content and the measured minutes as the budget.

---

## 10. Invite message to Adrian

> Adrian — we're running the first cohort of a two-stage programme. **Stage 1:** you own your repo and set up your own coding harness, while your current builder keeps working exactly as it does now. **Stage 2, if and when you want it:** you leave the builder and run it all yourself. Five sessions, around thirty minutes each, voice or typed, and you keep the written record. Before we start: which builder are you on, and does it connect to GitHub today?

One question, answerable in a line. No link on the first contact.

---

## 11. Open business question

The two-stage shape creates a pricing question the brief does not answer: **is Stage 2 included in the $79, or a separate later purchase?** Including it makes the promise cleaner and costs more voice minutes; making it separate turns Stage 1 into the product and Stage 2 into the start of the ongoing relationship. The debrief question 1 is designed to answer it.
