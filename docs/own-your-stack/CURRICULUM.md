# Own Your Stack — curriculum and concierge runbook

**Date:** 10 December 2026
**Purpose:** get Adrian through the first run, and produce the feedback and measurements that `content.ts` is written from.
**Status:** run this **concierge** — no app required. The app automates what this proves.

---

## 0. Why concierge first

The build brief (`BUILD_HANDOFF.md`) says the curriculum must be authored before `content.ts` is written. The fastest way to author it is to **run it with Adrian by hand** this week: a call (or the existing coach agent) plus a shared document.

That gives, in days rather than weeks:

- the real **minutes per module**, which sets the voice allowance;
- **where founders actually stall** — almost certainly exports and the harness install, not the concepts;
- the **questions the course doesn't answer**, which are the next modules;
- a **price signal** from someone who has just done it.

The rule is the rubric's: prove the experience before building the infrastructure. A five-session concierge run is the floor; the app is the scale layer.

**Do not wait for:** the course route group, the distributor portal, Stripe, or the VoiceWidget layout. None of them change what Adrian does.

---

## 1. How the run works

- **Format:** five sessions, 20–35 minutes each, by voice or typed. Typed is a first-class path — if a session is typed, note it.
- **Who:** the operator (or a coach agent) asks; Adrian produces the artefact live and pastes/opens it.
- **Time budget:** 160 minutes of session time + a 15-minute debrief. This is the **measurement target** that becomes the product's allowance; if the real total exceeds it, the course is too long and the extra is for wave two.
- **The written record:** one shared document per founder. Each module adds its artefact link and the answers. Adrian keeps it — that is the thing he walks away with.
- **No links on the first contact; one question he can answer in a line.**

---

## 2. Session 0 — pre-flight (async, ~5 minutes)

Send one message, not a form. The answer starts the run.

> Which builder are you on (Emergent / Lovable / Base44 / Bolt / other), and what is the single most annoying thing about it right now?

Record: builder, the friction he names, whether he already has a GitHub repo, whether he can export.

**If he cannot export at all, stop and say so.** Module 1 becomes manual reconstruction, which is a materially harder course and a different price. Find that out before session 1.

---

## 3. The five modules

Each module has: **goal**, **what the coach asks**, **the artefact**, **the checkpoint** (evidence the coach pulls, never "did you do it?"), **typical time**, and **the failure mode**.

### Module 1 — Get the code out (30 min)

- **Goal:** the code lives in a repo Adrian owns, and `main` is the source of truth.
- **Coach asks:** where the code runs now; what export or GitHub connection the builder offers; whether the export includes config and secrets or only source.
- **Artefact:** a GitHub repo under Adrian's account, first commit, `main` branch.
- **Checkpoint:** he opens the repo and reads the file list; the coach confirms the app source is there, not just a build artifact.
- **Builder branches:** prefer the builder's GitHub connection if it exists; otherwise export a zip, unzip locally, `git init`, commit, push. Treat a source-only export as success; secrets and env are Module 5.
- **Failure mode:** the export is one-way, incomplete, or references builder-only services. Note exactly what was missing — that is a fact about the market, not just about Adrian.

### Module 2 — Own the environment (35 min)

- **Goal:** the repo is cloned locally, a coding harness is installed, and a model answers from the repo.
- **Coach asks:** operating system; whether he has a model key; what he wants the assistant to be able to do on day one.
- **Artefact:** the repo cloned; the harness installed; one successful edit made by the assistant.
- **Checkpoint:** he pastes a short answer the assistant produced **about his own repo** (e.g. "what does the home page render?"). An answer about a different repo fails the checkpoint.
- **Failure mode:** install and key setup. This is the most likely place a non-technical founder stalls; count the minutes and note the exact step.

### Module 3 — Make the assistant safe (25 min)

- **Goal:** the assistant has a repo guide, guardrails, and a rule that it never pushes to `main`.
- **Coach asks:** what he is afraid the assistant will break; which files are off-limits.
- **Artefact:** a repo guide (`CLAUDE.md` / `AGENTS.md`) committed; a feature branch; a pull request opened.
- **Checkpoint:** the PR URL exists, and the guide names at least one off-limits path.
- **Failure mode:** the guide is generic boilerplate. A guide that does not name his own risk is not done.

### Module 4 — Work the loop (35 min)

- **Goal:** he can take an idea to merged code without the builder.
- **Coach asks:** one small real change he wants (a copy tweak, a broken link, a label).
- **Artefact:** branch → edit → test → review → merge, on that change.
- **Checkpoint:** the change is in `main`, and he can explain each step back to the coach.
- **Failure mode:** the change is a file the assistant touches but he cannot explain. That is the builder dependency again, one layer down.

### Module 5 — Own the runtime (35 min)

- **Goal:** it deploys from his repo, on his account, with his secrets, and he can roll back.
- **Coach asks:** where it runs now; what env vars exist; where the domain is registered.
- **Artefact:** a deploy from his repo; secrets set in the host, not in code; a rollback demonstrated.
- **Checkpoint:** the URL loads from the new deploy, and the rollback is shown, not described.
- **Failure mode:** the domain cutover. Split it out if it runs long; a working deploy on a default URL beats a broken cutover.

---

## 4. Capture after every session (the dataset)

Five fields, under two minutes:

| Field | Why |
|---|---|
| **Confidence** 1–5 | Did the checkpoint land, or was it a pass he doesn't believe? |
| **Blocker** (free text) | The one thing that was confusing or didn't work. |
| **Unanswered question** | What the course should have told him and didn't. |
| **Minutes used** | The measurement that becomes the allowance. |
| **Artefact URL** | Evidence the checkpoint was real. |

Provenance on every answer: `voice` or `text`. An answer with no provenance is a bug, even in a concierge run. These map directly to `course_sessions`, `course_answers` and `course_events`.

---

## 5. The debrief (15 minutes, once, at the end)

Calibrated as one experienced operator giving candid feedback, not a testimonial. Ask, and write the answers down:

1. Would you pay $79 for this? What would you have paid? What would make it not worth it?
2. What almost made you quit, and at which module?
3. What should be removed — which part was filler?
4. What did you have to figure out yourself that the course should have told you?
5. Who else do you know on a builder who is stuck the same way?

Question 5 is the distribution signal: if he cannot name anyone, the distributor thesis for this product is unproven.

---

## 6. Hypotheses to falsify

Written before the run, so the run can prove them wrong:

- **H1.** Export is the real blocker, and it is worse than the concepts. → Module 1 test.
- **H2.** The harness install is where non-technical founders stall. → Module 2 test.
- **H3.** Secrets and deploy are the second stall. → Module 5 test.
- **H4.** Two of the five modules are trivia for a founder who has shipped. → Cut or merge them.
- **H5.** The written record is the thing he values, more than the code. → Ask in the debrief.

If H4 fires, the course is four modules and the price and allowance both change.

---

## 7. Exit criteria — when to build

Encode into `content.ts` only when:

- Adrian completed all five modules and holds the artefacts;
- the real minutes are measured, and the total is inside the 180-minute allowance (or the allowance is revised);
- the debrief is written down;
- at least one hypothesis is confirmed or falsified — a run that changed nothing is a run that wasn't read.

Then the build session replaces the manual delivery with the shared `VoiceWidget` and the `course_*` tables, using this document as the content and the measured minutes as the budget.

---

## 8. Invite message to Adrian

> Adrian — we're running the first cohort of a five-session migration off **[builder]** onto your own stack: your repo, your harness, your deploy, so you can change your own code without re-prompting the builder. Five sessions, around thirty minutes each, by voice or typed, and you keep the written record. Before we start: what is the single most annoying thing about **[builder]** right now?

One question, answerable in a line. No link on the first contact.
