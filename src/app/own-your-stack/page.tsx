// @explanatory-header-exempt — the dark hero opens with what this is, what to do and why it
// matters (badge + H1 + the programme paragraph); a full <ExplanatoryHeader/> would duplicate it
// and clash with the marketing theme. Same exemption as the home page.
import type { Metadata } from 'next'
import {
  ArrowRight,
  Check,
  GitBranch,
  Globe,
  KeyRound,
  Laptop,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { CourseSessionBadge } from '@/components/own-your-stack/CourseSessionBadge'
import { OwnYourStackVoice } from '@/components/own-your-stack/OwnYourStackVoice'
import { OYS_PLANS, formatPlanPrice } from '@/lib/own-your-stack/pricing'

export const metadata: Metadata = {
  title: 'Own Your Stack',
  description:
    'A two-stage programme for founders on Emergent, Lovable, Base44 and Bolt: put your source in a repo you own and your own coding harness on it, then leave the builder when you are ready.',
}

const pains = [
  {
    icon: GitBranch,
    title: 'There is no git log',
    body: 'Every change is a prompt. You never saw a diff — the exact lines that changed — approved it, or kept a commit (a saved snapshot) you can roll back to. When the builder rewrites a file you did not mention, you find out by looking at the app.',
  },
  {
    icon: Laptop,
    title: 'The export is a zip that will not run',
    body: 'The export (the copy you download) opens, then the install or the build fails. The database, auth, storage and environment live in the builder, not in the code you were handed.',
  },
  {
    icon: KeyRound,
    title: 'The secrets are not yours',
    body: 'Your API keys (secrets) sit in a settings panel with no export. The database is managed by the builder. The domain (your web address) points at their nameservers. Every one of those is leverage you do not hold.',
  },
  {
    icon: Users,
    title: 'You cannot hire into it',
    body: 'No repo, no pull requests (a request to merge a change), no review. You cannot hand the project to a developer, so you cannot buy your way out of the ceiling either.',
  },
]

const modules = [
  {
    n: 1,
    stage: 'Stage 1',
    name: 'Connect the repo',
    youDo:
      'Open your builder GitHub connection. If it has one, connect it. If it does not, export the zip, unzip it, run git init (start tracking the folder), and push it (upload it) to a new repo you own.',
    why:
      'The code stops being hostage. It is a copy you can read, diff, back up and hand to anyone, while your builder keeps running the app exactly as it does now.',
    proves:
      'The repo opens and the file list is your source, not a build artifact. We record which way your builder syncs, because that decides how safely the harness can write.',
  },
  {
    n: 2,
    stage: 'Stage 1',
    name: 'Stand up your harness',
    youDo:
      'Clone the repo (download your copy). Run the install. Start it locally. Install Claude Code — an AI assistant on your own computer — point it at the folder, and ask it to explain the home page.',
    why:
      'You get a second way to change the code that spends no credits and waits for no builder. Then we probe whether the code actually runs outside the platform.',
    proves:
      'The assistant answers a question about your own repo, and the probe records one of three outcomes: runs, runs with dependencies, or does not run.',
  },
  {
    n: 3,
    stage: 'Stage 1',
    name: 'Make it safe',
    youDo:
      'Write the repo guide. Add the rule: never push to main (the main copy of your code). Make the first branch (a separate copy you can try things on) and let the assistant change one line on it.',
    why:
      'Trying things becomes safe. Nothing the assistant does can touch the app your customers are using, and nothing it does spends a credit.',
    proves:
      'The guide names your own off-limits paths, and the change lives on a branch, not on main.',
  },
  {
    n: 4,
    stage: 'Stage 2',
    name: 'Work the loop',
    youDo:
      'Pick a one-line change. Branch, edit, run it, open a pull request (a request to merge your change), review the diff (the exact lines that changed), merge.',
    why:
      'This is the loop every engineer already uses, which is why you can now hire one, or be one.',
    proves: 'The change is on a main you control, and you can explain each step back.',
  },
  {
    n: 5,
    stage: 'Stage 2',
    name: 'Own the runtime',
    youDo:
      'Connect the repo to a host. Set the environment variables (settings like API keys). Deploy (put it live). Point the domain (your web address) at it. Perform a rollback (undo the deploy).',
    why: 'Secrets, data and domain stop being leverage the builder holds over you.',
    proves: 'The URL loads from your deploy, and the rollback was shown, not described.',
  },
]

const included = [
  'A true copy of the source in a repo you own',
  'Your own coding harness, pointed at that repo',
  'A guardrailed repo guide so the assistant cannot wander',
  'A verified answer on whether your code runs outside the builder',
]

const controlIncluded = [
  'A deploy from your repo, on your own accounts',
  'Your secrets and data under your control',
  'Domain cutover (moving your web address), with a rollback (undoing a deploy) you have performed',
  'The full loop, without the builder',
]

export default function OwnYourStackPage() {
  const own = OYS_PLANS.own
  const control = OYS_PLANS.control

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-sm text-accent">
            First cohort · free · Stage 1
          </span>
          <h1 className="mt-6">Own your code, without leaving the tool you already know.</h1>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-gray-light sm:text-xl">
            A five-session programme for founders on Emergent, Lovable, Base44 and Bolt. Stage 1 puts
            your source in a repo you own — the folder of your code that lives on GitHub — and stands
            up your own coding harness: an AI assistant on your own computer that can edit that code.
            Your builder keeps running your app. Stage 2 is yours when you are ready to leave.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button href="#talk" size="lg">
              Talk it through <ArrowRight size={20} />
            </Button>
            <Button href="#how" variant="secondary" size="lg">
              See exactly what you do
            </Button>
          </div>
          <p className="mt-6 text-sm text-gray-light">Sold through your advisor. No subscription.</p>
          <CourseSessionBadge />
        </div>
      </section>

      {/* The ceiling */}
      <section className="section bg-gray-dark">
        <div className="mx-auto max-w-6xl">
          <p className="mb-3 font-medium text-accent">The ceiling</p>
          <h2>The builder got you started. Now it is the ceiling.</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {pains.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-xl border border-gray-border bg-black/30 p-6">
                <Icon className="text-orange" size={22} aria-hidden />
                <h3 className="mt-4 text-lg">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-light">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Talk it through */}
      <section id="talk" className="section">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
          <div>
            <p className="mb-3 font-medium text-accent">Talk it through</p>
            <h2>Ask before you decide.</h2>
            <p className="mt-4 leading-relaxed text-gray-light">
              Morgan can tell you whether your builder exports, what Stage 1 actually changes, and
              what Stage 2 involves. Voice or typed — the text box works without a microphone.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-gray-light">
              <li>&ldquo;My builder is Lovable. What do I get in Stage 1?&rdquo;</li>
              <li>&ldquo;Will my app keep working while I do this?&rdquo;</li>
              <li>&ldquo;What breaks if I leave the builder?&rdquo;</li>
            </ul>
            <p className="mt-6 text-xs text-gray-light">
              This is the same voice stack every product we build runs on — the shared widget, not a
              recording.
            </p>
          </div>
          <div className="rounded-2xl border border-gray-border bg-gray-dark p-4 sm:p-6">
            <OwnYourStackVoice />
          </div>
        </div>
      </section>

      {/* What you actually do */}
      <section id="how" className="section bg-gray-dark">
        <div className="mx-auto max-w-5xl">
          <p className="mb-3 font-medium text-accent">Session by session</p>
          <h2>What you actually do</h2>
          <p className="mt-4 max-w-3xl text-gray-light">
            Five sessions, step by step. Every one ends with something you produced and the coach can
            check — a repo, a branch, a pull request, a live URL. Nothing is marked done because you
            said so, and you can pause and pick it up later.
          </p>

          <div className="mt-10 space-y-4">
            {modules.map((step) => (
              <div key={step.n} className="rounded-2xl border border-gray-border bg-black/30 p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      step.stage === 'Stage 1' ? 'bg-accent text-black' : 'bg-orange text-white'
                    }`}
                  >
                    {step.n}
                  </span>
                  <span className="text-xs uppercase tracking-widest text-gray-light">
                    {step.stage}
                  </span>
                  <h3 className="text-lg">{step.name}</h3>
                </div>
                <dl className="mt-5 grid gap-5 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-accent">
                      You do
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-gray-light">{step.youDo}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-accent">
                      Why it works
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-gray-light">{step.why}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-accent">
                      How we know
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-gray-light">{step.proves}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* The ladder */}
      <section id="stages" className="section">
        <div className="mx-auto max-w-6xl">
          <p className="mb-3 font-medium text-accent">The ladder</p>
          <h2>Two stages. Stop after the first.</h2>
          <p className="mt-4 max-w-3xl text-gray-light">
            Stage 1 is a complete outcome: you own the code and you can work on it. Stage 2 is the
            cutover, and you buy it only when you want your changes live.
          </p>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col rounded-2xl border border-accent/40 bg-gradient-to-br from-accent-light to-black p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-accent">Stage 1</p>
                  <h3 className="mt-1 text-2xl">{own.name}</h3>
                </div>
                <p className="text-right">
                  <span className="block text-2xl font-bold">{formatPlanPrice(own)}</span>
                  <span className="text-xs text-gray-light">one-off</span>
                </p>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-gray-light">{own.summary}</p>
              <ul className="mt-6 space-y-3">
                {included.map((item) => (
                  <li key={item} className="flex gap-3 text-sm">
                    <Check className="mt-0.5 shrink-0 text-accent" size={18} aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 rounded-lg border border-orange/30 bg-orange/10 p-3 text-sm text-orange">
                Your builder still runs your app. Changes you make stay on a branch until Stage 2.
              </p>
              <div className="mt-6">
                <Button href="/contact" variant="secondary" fullWidth>
                  Start with Stage 1
                </Button>
              </div>
            </div>

            <div className="flex flex-col rounded-2xl border border-gray-border bg-gray-dark p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-gray-light">Stage 2</p>
                  <h3 className="mt-1 text-2xl">{control.name}</h3>
                </div>
                <p className="text-right">
                  <span className="block text-2xl font-bold">{formatPlanPrice(control)}</span>
                  <span className="text-xs text-gray-light">one-off</span>
                </p>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-gray-light">{control.summary}</p>
              <ul className="mt-6 space-y-3">
                {controlIncluded.map((item) => (
                  <li key={item} className="flex gap-3 text-sm">
                    <Check className="mt-0.5 shrink-0 text-accent" size={18} aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 rounded-lg border border-gray-border bg-black/30 p-3 text-sm text-gray-light">
                You can start here if you already own the repo and run a harness.
              </p>
              <div className="mt-6">
                <Button href="/contact" fullWidth>
                  Add Control Your Stack
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Who it is for */}
      <section className="section bg-gray-dark">
        <div className="mx-auto max-w-5xl">
          <p className="mb-3 font-medium text-accent">Who it is for</p>
          <h2>You have something worth keeping.</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-gray-border bg-black/30 p-6">
              <KeyRound className="text-accent" size={22} aria-hidden />
              <h3 className="mt-4 text-lg">Customers and a domain</h3>
              <p className="mt-2 text-sm text-gray-light">
                You are not prototyping any more. Real people depend on what you built.
              </p>
            </div>
            <div className="rounded-xl border border-gray-border bg-black/30 p-6">
              <Globe className="text-accent" size={22} aria-hidden />
              <h3 className="mt-4 text-lg">A builder you have outgrown</h3>
              <p className="mt-2 text-sm text-gray-light">
                Exports, credits, no review, locked secrets. The tool that got you here is in the way.
              </p>
            </div>
            <div className="rounded-xl border border-gray-border bg-black/30 p-6">
              <ShieldCheck className="text-accent" size={22} aria-hidden />
              <h3 className="mt-4 text-lg">Ownership before cutover</h3>
              <p className="mt-2 text-sm text-gray-light">
                You want the code in your hands first, and the runtime when you are ready — not both
                in one weekend.
              </p>
            </div>
          </div>
          <p className="mt-6 text-sm text-gray-light">
            Not for you if you have not shipped yet. This is a migration, not a course in programming.
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="section">
        <div className="mx-auto max-w-3xl text-center">
          <h2>Start where you are.</h2>
          <p className="mt-4 text-gray-light">
            Stage 1 keeps your builder and gives you the code. Stage 2 is there when you want it live.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button href="#talk" size="lg">
              Talk it through <ArrowRight size={20} />
            </Button>
            <Button href="#how" variant="secondary" size="lg">
              See exactly what you do
            </Button>
          </div>
        </div>
      </section>
    </>
  )
}
