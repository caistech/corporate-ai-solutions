// @explanatory-header-exempt — the dark hero opens with what this is, what to do and why it
// matters (badge + H1 + the programme paragraph); a full <ExplanatoryHeader/> would duplicate it
// and clash with the marketing theme. Same exemption as the home page.
import type { Metadata } from 'next'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  GitBranch,
  Globe,
  KeyRound,
  Laptop,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { OYS_PLANS, formatPlanPrice } from '@/lib/own-your-stack/pricing'

export const metadata: Metadata = {
  title: 'Own Your Stack',
  description:
    'A two-stage programme for founders on Emergent, Lovable, Base44 and Bolt. Own your code and your harness while your builder keeps running, then leave the builder when you are ready.',
}

const problems = [
  {
    icon: GitBranch,
    title: 'The code is not yours',
    body: 'One-way exports, no pull-request review, no history you control. The source is there — it is just not yours to operate.',
  },
  {
    icon: Laptop,
    title: 'Every change is another prompt',
    body: 'You cannot touch the code directly. You describe the change, spend the credits, and hope the builder understood.',
  },
  {
    icon: AlertTriangle,
    title: 'Leaving looks like a rewrite',
    body: 'Secrets, data, deploy and domain all live inside the platform, so the exit feels like starting again.',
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
  'Domain cutover, with a rollback you have performed',
  'The full loop, without the builder',
]

const stageOne = [
  {
    name: 'Connect the repo',
    detail:
      'A true copy of your source in a GitHub repo you own. We record which way your builder syncs, because that decides how you work safely.',
  },
  {
    name: 'Stand up your harness',
    detail:
      'A coding agent on your machine, pointed at your repo. One change on a branch — then we probe whether the code runs outside the builder.',
  },
  {
    name: 'Make it safe',
    detail:
      'A repo guide, permission guardrails, and one rule: the assistant never writes main while your builder owns it.',
  },
]

const stageTwo = [
  {
    name: 'Work the loop',
    detail:
      'Take ownership of main, bring the prepared work across, test it, review it, ship it — without re-prompting a builder.',
  },
  {
    name: 'Own the runtime',
    detail:
      'Deploy from your repo, on your accounts. Your secrets, your data, your domain, and a rollback you have actually performed.',
  },
]

export default function OwnYourStackPage() {
  const own = OYS_PLANS.own
  const control = OYS_PLANS.control

  return (
    <>
      {/* Hero — the page opens with what this is, what to do and why it matters */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-sm text-accent">
            First cohort · free · Stage 1
          </span>
          <h1 className="mt-6">Own your code, without leaving the tool you already know.</h1>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-gray-light sm:text-xl">
            A five-session programme for founders on Emergent, Lovable, Base44 and Bolt. Stage 1 puts
            your source in a repo you own and puts your own coding harness on it, while your builder
            keeps running your app. Stage 2 is yours when you are ready to leave.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button href="#stages" size="lg">
              Compare the two stages <ArrowRight size={20} />
            </Button>
            <Button href="#how" variant="secondary" size="lg">
              See the five sessions
            </Button>
          </div>
          <p className="mt-6 text-sm text-gray-light">Sold through your advisor. No subscription.</p>
        </div>
      </section>

      {/* The ceiling */}
      <section className="section bg-gray-dark">
        <div className="mx-auto max-w-5xl">
          <p className="mb-3 font-medium text-accent">The ceiling</p>
          <h2>The builder got you started. Now it is the ceiling.</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {problems.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-xl border border-gray-border bg-black/30 p-6">
                <Icon className="text-orange" size={22} aria-hidden />
                <h3 className="mt-4 text-lg">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-light">{body}</p>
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
            {/* Own */}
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

            {/* Control */}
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

      {/* How it runs */}
      <section id="how" className="section bg-gray-dark">
        <div className="mx-auto max-w-6xl">
          <p className="mb-3 font-medium text-accent">How it runs</p>
          <h2>Five sessions, two stages</h2>
          <p className="mt-4 max-w-3xl text-gray-light">
            Voice or typed. Every session ends with something you produced and the coach can check —
            a repo, a branch, a pull request, a live URL. Nothing is marked done because you said so.
          </p>

          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            <div>
              <h3 className="text-xl">Stage 1 · Own the code · about 80 minutes</h3>
              <ol className="mt-5 space-y-4">
                {stageOne.map((step, index) => (
                  <li key={step.name} className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-black">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium">{step.name}</p>
                      <p className="mt-1 text-sm leading-relaxed text-gray-light">{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <h3 className="text-xl">Stage 2 · Make it live · about 70 minutes</h3>
              <ol className="mt-5 space-y-4">
                {stageTwo.map((step, index) => (
                  <li key={step.name} className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange text-sm font-bold text-white">
                      {index + 4}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium">{step.name}</p>
                      <p className="mt-1 text-sm leading-relaxed text-gray-light">{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Who it is for */}
      <section className="section">
        <div className="mx-auto max-w-5xl">
          <p className="mb-3 font-medium text-accent">Who it is for</p>
          <h2>You have something worth keeping.</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-gray-border bg-gray-dark p-6">
              <KeyRound className="text-accent" size={22} aria-hidden />
              <h3 className="mt-4 text-lg">Customers and a domain</h3>
              <p className="mt-2 text-sm text-gray-light">
                You are not prototyping any more. Real people depend on what you built.
              </p>
            </div>
            <div className="rounded-xl border border-gray-border bg-gray-dark p-6">
              <Globe className="text-accent" size={22} aria-hidden />
              <h3 className="mt-4 text-lg">A builder you have outgrown</h3>
              <p className="mt-2 text-sm text-gray-light">
                Exports, credits, no review, locked secrets. The tool that got you here is in the way.
              </p>
            </div>
            <div className="rounded-xl border border-gray-border bg-gray-dark p-6">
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
      <section className="section bg-gray-dark">
        <div className="mx-auto max-w-3xl text-center">
          <h2>Start where you are.</h2>
          <p className="mt-4 text-gray-light">
            Stage 1 keeps your builder and gives you the code. Stage 2 is there when you want it live.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button href="/contact" size="lg">
              Talk it through <ArrowRight size={20} />
            </Button>
            <Button href="#how" variant="secondary" size="lg">
              See the five sessions
            </Button>
          </div>
        </div>
      </section>
    </>
  )
}
