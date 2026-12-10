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
- **whether the exported code runs outside the builder** — the single fact that decides if Stage 2 is a migration or a rebuild;
- the **questions the course doesn't answer**, which are the next modules;
- a **price signal** from someone who has just done it.

The rubric's rule: prove the experience before building the infrastructure. A five-session concierge run is the floor; the app is the scale layer.

**Do not wait for:** the course route group, the distributor portal, Stripe, or the VoiceWidget layout. None of them change what Adrian does.

---

## 0.1 First-run findings — Adrian, Emergent, 2026-12-10

The first concierge run produced the correction this document exists for. Put simply: **the first blocker was not the concept or the builder. It was a merge.**

- Adrian, on Emergent, saved a branch and tried to merge it into `main`. He hit **three conflicts** (two backend, one frontend) and, unsure, clicked **"accept current change" for all three**. In a merge, *current* is the side already on the receiving branch, so accepting it for every file keeps one side and silently discards the other. He may have lost work in those files.
- The merge then failed at **"Install dependencies — exit code 1"**. Exit code 1 is the result, not the cause; the cause is the `npm ERR!` line above it, most likely `npm ci` against a lockfile that no longer matches.
- **What changed as a result:** Module 1 now *makes `main` green* before anything else, teaches conflict literacy, and the probe runs `npm ci` and the build — not just `npm run dev`.
- **Allowance implication:** hand-holding a true newbie is longer than the module estimate. Module 1 alone is now 30 minutes and Stage 1 is ~90, which is the whole 90-minute allowance with no room for a stuck step. Raise the per-stage cap to **150 minutes** (voice ~$11.50, plus inference, still ~60% contribution); do not leave the course one bad session away from its cap.

Two hypotheses moved: **H1** (the builder does not pull from the repo) is confirmed as the working assumption, and the *install* stall is shown to arrive **before** the course begins, not in Module 5.

---

## 1. Design assumption: the builder does not pull from the repo

**Assume, by default, that the coding platform only writes *out* to GitHub — it does not read the repo back in.** Emergent certainly behaves this way; verify per builder, but design for no-pull.

That has a hard consequence, and the course must be honest about it:

> A change made in the repo **does not reach the live app** while the builder is the runtime. It is preparation, not delivery.

So there are two possible Stage 1s, and this run has to tell us which one is worth $79:

- **Stage 1a — own the source (the default we can promise today).** A true copy of the code in a repo he owns, plus a harness that can read and change it — on branches. His app keeps running on the builder, unchanged. The outcome is **ownership and readiness**, not a live change.
- **Stage 1b — own the source and run it.** Add a deploy from the repo on a second URL, while the builder still serves production. The outcome is a **working owned copy**. This is only possible if the code runs outside the builder.

Module 2 runs the probe that decides between them. Do not promise 1b before the probe.

### The stages, and what each is worth

**Stage 1 — Own Your Stack, USD$79 + tax (≈80 min).** He keeps using the builder exactly as now. He gains a repo he owns, a harness he can drive, and a verified answer to "will this code survive without the builder?"

**Stage 2 — Control Your Stack, USD$99 + tax (≈70 min, or start here).** Merge the prepared work onto a `main` he controls, deploy it, move the domain and the data, and stop depending on the builder.

Each is its own purchase, each split 50/50 with the distributor. Decided 2026-12-10.

**Why this order:** ownership first, cutover only when he is ready. The builder keeps serving his customers throughout Stage 1; nothing about his day breaks.

**The friction is the bridge, and it must be disclosed.** Stage 1's limit — the builder still runs the app, so the harness's changes sit on branches — is the honest reason to buy Stage 2. Say it at the point of sale, show it at the Stage 1 exit, and name Control Your Stack there. Friction that drives the next step is a product ladder; friction the buyer discovers after paying is a broken promise.

---

## 2. How the run works

- **Format:** six sessions, 20–35 minutes each, by voice or typed. Typed is a first-class path — if a session is typed, note it.
- **Who:** the operator (or a coach agent) asks; Adrian produces the artefact live and pastes/opens it.
- **Time budget:** Stage 1 is ~110 minutes, Stage 2 ~70, plus a 15-minute debrief — 195 in all. This is the **measurement target**; the product's cap sits higher (150 per stage) so one stuck step does not end the session.
- **Stopping is allowed.** A founder who completes Stage 1 and stops has a true copy and a working harness. Record where he stopped.
- **The written record:** one shared document per founder. Each module adds its artefact link and the answers. Adrian keeps it.
- **No links on the first contact; one question he can answer in a line.**

---

## 2.1 Newbie-first — the agent leads, in plain words

Adrian's first run proved the audience: a founder on a builder may never have used GitHub, a branch, a pull request or a terminal. The course is not a set of instructions to read; it is someone talking them through, one step at a time, checking each step before moving on.

**The opening intake — the agent asks, in this order:**

1. What did you use to build the app — Emergent, Lovable, Base44, Bolt, or something else?
2. Have you used GitHub before? If not, that is fine; I will walk you through it.
3. Do you have a GitHub account? If not, we will make one; it takes two minutes.
4. Do you work on a Mac or Windows?
5. Have you ever typed a command into a terminal? If not, I will tell you exactly what to type.
6. What is the app called, and who uses it?
7. What is the most annoying thing about the builder right now?

**Plain-language rule:** never use a term without a gloss at first use, and ask before assuming.

- **repo** — a folder of your code that lives on GitHub, with its history.
- **commit** — a saved snapshot you can go back to.
- **branch** — a copy you can try things on without changing the main one.
- **pull request** — a request to merge your branch into main, with a diff someone can review.
- **merge** — bringing the two copies together; when both changed the same lines, that is a conflict.
- **CI** — an automatic check that your code installs and builds.
- **DNS** — the phone book that points your domain at a server.

**The scaffold checklist.** In the app, session 1's six pieces are a checklist: each row ticked **The builder** or **Me**. The six answers persist, and the coach reads them with `get_scaffold_inventory` in this and every later session — so a founder never repeats them.

**The text path answers.** Typing to Morgan in the course gets a real reply from the same prompt and tools — not a queue. If voice cannot connect, the text thread *is* the session.

**At a merge conflict, stop them.** If the user says they are about to click "accept current change" on every file, stop: explain that it keeps one side and throws the other away, and look at each file together. That is the exact failure from the first run.

**Internal time and cap — never shown to the founder.** Hand-holding a true newbie takes longer than the module estimate: target ~110–130 minutes for Stage 1 and set the **cap at 150** so one stuck step does not eat the allowance. But a duration is a cost measure, not a promise: **never tell the founder how long it takes.** No clock, no "about 90 minutes", no minute counter on any founder-facing surface. The session ends when the step is done; near the cap the coach gives a spoken wrap-up and the session resumes later. The landing page says "step by step", never a number.

---

## 3. Session 0 — pre-flight (async, ~5 minutes)

One message, not a form:

> Which builder are you on (Emergent / Lovable / Base44 / Bolt / other), and does it connect to GitHub today?

Record: builder, whether a repo already exists, whether the builder connects to GitHub, and **which direction the sync runs**. Verify it; don't assume the answer carries from builder to builder.

| Sync direction | Default? | What the harness may write | What it means |
|---|---|---|---|
| Builder **pushes out** to the repo (one-way) | **Yes — assume this** | **Branches only. Never `main`.** | `main` belongs to the builder. Repo changes don't reach the app. |
| Builder **pulls from** the repo | No | `main` (the repo is the source of truth) | Best case; the harness's changes can reach the app. |
| **Two-way** | No | Branches, then PRs | Workable; merges are the risk. |
| **None** | Sometimes | A repo from an export | Works, but the builder and repo drift, so Stage 2 arrives sooner. |

If he cannot get the source into a repo at all, Stage 1 is manual reconstruction — a different course and a different price. Find that out before session 1.

---

## 4. Stage 1 — own the code (110 minutes, 150 cap)

### Module 1 — Inventory the scaffold (20 min)

- **Goal:** name the pieces the builder supplied, and which of them he would lose by leaving.
- **Coach asks:** go down the six — sign-in, database, file storage, environment variables, deploy, domain — and for each, who set it up.
- **Artefact:** the six-row checklist in the app, each ticked **The builder** or **Me**.
- **Checkpoint:** all six answered; the coach reads them back via `get_scaffold_inventory` and confirms that the ones the builder owns are the Stage 2 work.
- **Failure mode:** treating it as a form to rush. The rows the founder does not recognise are the ones that turn Stage 2 into a rebuild.

### Module 2 — Connect the repo, and make `main` green (30 min)

- **Goal:** a true copy in a repo he owns, **with a `main` that installs and builds**, before the harness touches anything.
- **Coach asks:** does the builder connect to GitHub; has he changed anything in the repo yet; what does the builder do to a repo change; is `main` currently green.
- **Artefact:** a repo he owns, connected to the builder (or an export pushed to it), and a clean checkout that installs and builds.
- **Checkpoint:** open the repo — the source is there, not just a build artifact. Then, on a clean clone, run the install **and** the build. Record the result. **A repo that does not install is not connected; it is the work.**
- **Conflict literacy — teach before the first local branch:** what *current* and *incoming* mean in a merge, and the rule: **never accept-all; resolve one file at a time; if unsure, stop and ask.** Accepting every conflict silently discards one side.
- **Failure mode:** a one-way push from the builder (expected — it sets the branch rule), or a `main` that fails to install. Both are findings, not obstacles. Watch for "accept current change" as the default move; it is the tell that this module is not done.

### Module 3 — Stand up the harness, and probe (35 min)

- **Goal:** a coding agent on his machine, pointed at his repo, that can read and change it — **and a verified answer to whether the code runs outside the builder.**
- **Coach asks:** operating system; whether he has a model key; what he wants it to help with.
- **Artefact:** the harness installed; one change made **on a branch**, never `main`.
- **Checkpoint A:** the harness answers a question about **his own** repo. An answer about another repo fails.
- **Checkpoint B — the probe:** clone the repo on his machine, run `npm ci`, the build, and the dev server — **not just the dev server**. Record one of three outcomes:
  - **runs** → Stage 1b is possible (a second URL), and Stage 2 is a migration;
  - **runs with missing env / external services** → note exactly what it depends on; Stage 2 is a migration with a services checklist;
  - **does not run** → **Stage 2 is a rebuild, not a migration.** This changes the product's promise and must be reported, not worked around.
- **Failure mode:** install and key setup — the most likely stall for a non-technical founder. Count the minutes and the exact step.

### Module 4 — Make it safe (25 min)

- **Goal:** the assistant has a repo guide, guardrails, and a rule that it **never writes `main`** (because the builder owns it until cutover).
- **Coach asks:** what he is afraid the assistant will break; which files are off-limits.
- **Artefact:** a repo guide (`CLAUDE.md` / `AGENTS.md`) committed; the branch rule in place.
- **Checkpoint:** the guide names at least one of **his** off-limits paths, and states that the harness works on branches until Stage 2.
- **Failure mode:** a guide that would apply to any repo. That is not done.

**Stage 1 exit:** he owns a true copy, drives his own harness on branches, and knows whether the code can survive without the builder. **A complete outcome — but not yet a live change.** End by showing the limit plainly — the change is on a branch, the live app hasn't moved — and naming Control Your Stack ($99). Do not oversell Stage 1; the limit is the reason the next step exists.

---

## 5. Stage 2 — make it live (70 minutes, or start here)

### Module 5 — Work the loop (35 min)

- **Goal:** he can take an idea to merged code on a `main` he controls.
- **Coach asks:** one small real change; which prepared branch to bring across.
- **Artefact:** take ownership of `main`, merge the prepared branch, run it, ship the change.
- **Checkpoint:** the change is in his `main` and he can explain each step.
- **Failure mode:** a change the assistant made that he cannot explain — the builder dependency again, one layer down.

### Module 6 — Own the runtime (35 min)

- **Goal:** it deploys from his repo, on his account, with his secrets, and he can roll back.
- **Coach asks:** where it runs now; what env vars exist; where the domain is registered.
- **Artefact:** a deploy from his repo; secrets set in the host, not in code; a rollback demonstrated.
- **Checkpoint:** the URL loads from the new deploy, and the rollback is **shown**, not described.
- **Failure mode:** the domain cutover. Split it into its own session if it runs long; a working deploy on a default URL beats a broken cutover.

**Stage 2 exit:** the builder is no longer in the path. Nothing depends on it.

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

Plus, from Module 2: **the probe outcome** (runs / runs with dependencies / does not run). It is the most valuable single data point in the run.

Provenance on every answer: `voice` or `text`. An answer with no provenance is a bug, even in a concierge run. These map to `course_sessions`, `course_answers` and `course_events`.

---

## 7. The debrief (15 minutes, once, at the end)

Calibrated as one experienced operator giving candid feedback, not a testimonial:

1. Would you pay **$79** for Own Your Stack knowing your app doesn't change yet? If not, would a working second URL (Stage 1b) change that?
2. Would you pay **$99** for Control Your Stack after Stage 1? What would make it not worth it?
3. What almost made you quit, and at which module?
4. What should be removed — which part was filler?
5. Who else do you know on a builder who is stuck the same way?

Question 1 is the real price test, because it isolates whether **ownership alone** is worth paying for. Question 5 is the distribution signal: if he cannot name anyone, the distributor thesis is unproven.

---

## 8. Hypotheses to falsify

Written before the run, so the run can prove them wrong:

- **H1.** Builders push to the repo and do not pull. Design for no-pull; a pulling builder is a bonus.
- **H2.** The exported code **runs outside the builder**. If it does not, Stage 2 is a rebuild and the promise changes. This is the largest risk to the product, and the probe settles it in week one.
- **H3.** The harness install is where non-technical founders stall.
- **H4.** Deploy and secrets are the second stall.
- **H5.** Ownership alone (Stage 1a) is worth $79. If it is not, Stage 1 must include a working second URL (1b) to be sellable.
- **H6.** Most founders stop after Stage 1. If so, Stage 1 is the product and Stage 2 is the upsell or the later ecosystem.
- **H7.** Founders do not know how to resolve a merge. "Accept current change" for every conflict is the default move, and it silently discards one side. Teach conflict literacy in Module 1, before the first local branch. *(Confirmed in the first run, 2026-12-10.)*

If H5 fails, the course is not sellable as specified — a repo the founder cannot deploy from is insurance, not a product. That is worth knowing before the build.

---

## 9. Exit criteria — when to build

Encode into `content.ts` only when:

- Adrian completed **at least Stage 1** and holds the artefacts;
- the **probe outcome** is recorded (H2 answered);
- the real minutes are measured, and the total is inside the 180-minute allowance (or the allowance is revised);
- the debrief is written down;
- at least one hypothesis is confirmed or falsified — a run that changed nothing is a run that wasn't read.

Then the build session replaces the manual delivery with the shared `VoiceWidget` and the `course_*` tables, using this document as the content and the measured minutes as the budget.

---

## 10. Invite message to Adrian

> Adrian — we're running the first cohort of a two-stage programme. **Stage 1:** you own your repo and set up your own coding harness, while your current builder keeps working exactly as it does now. **Stage 2, if and when you want it:** you leave the builder and run it all yourself. Five sessions, around thirty minutes each, voice or typed, and you keep the written record. Before we start: which builder are you on, and does it connect to GitHub today?

One question, answerable in a line. No link on the first contact.

---

## 11. Open business questions

1. **Stage 1a or 1b?** If ownership alone doesn't sell (H5), the $79 promise must include a working second URL. That depends on the probe, and on whether the extra deploy is worth the voice minutes.
2. **If 1b, is the self-deploy inside the $79 or a third rung?** Inside thins the margin; a third rung makes the ladder $79 → $X → $99.
3. **What happens if the code does not run outside the builder?** Stage 2 becomes a rebuild. That is a different product (and a different price) and the promise must say so before anyone pays.
