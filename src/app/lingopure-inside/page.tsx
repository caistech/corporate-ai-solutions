// @explanatory-header-exempt — the page opens with a hand-built hero
// ("Be understood the first time, every time." + the what/why copy beneath
// it) that answers what/what-to-do/why on its own, same pattern as
// src/app/infera/page.tsx
// app/lingopure-inside/page.tsx
// GBTA-direct LingoPure Inside offer page — heavy GBTA branding, light
// "LingoPure Inside" badge (per the 2027-01-02 build). This is the
// GBTA-as-distributor-and-client case: checkout itself runs on the
// lingopureai app (/inside/gbta-distributor), not duplicated here — this
// page is a thin marketing front door that links out to it.
//
// CHECKOUT_URL points at the sandbox deployment. Swapping it for a real
// production domain is Gate-2-gated (no domain purchase pre-GO, per the
// portfolio build-to-validate rule) — not an oversight to fix now.
import { Metadata } from 'next'
import { Button } from '@/components/ui/Button'

const CHECKOUT_URL = 'https://purelingo-app-sandbox.vercel.app/inside/gbta-distributor'

export const metadata: Metadata = {
  title: 'LingoPure Inside — Pronunciation Coaching',
  description:
    'Pronunciation coaching for professionals. A 20\u201325 minute AI voice assessment finds the specific sounds costing you clarity at work, then a 4-week sprint drills exactly those, with a measured re-test at week 2 and week 4.',
}

export default function LingoPureInsidePage() {
  return (
    <>
      <section className="section bg-grid min-h-[60vh] flex items-center">
        <div className="max-w-4xl mx-auto">
          <div className="tag mb-4">Pronunciation Coaching for Professionals</div>
          <h1 className="mb-6">
            Be understood the <span className="text-gradient-accent">first time</span>, every time.
          </h1>
          <p className="text-2xl text-gray-light mb-4">
            &ldquo;Sorry, can you say that again?&rdquo; A meeting that moves on without you. Holding
            back in a call because you&apos;re not sure you&apos;ll be understood. That&apos;s not a
            confidence problem &mdash; it&apos;s usually a handful of specific sounds in your
            pronunciation, and they&apos;re fixable.
          </p>
          <p className="text-2xl text-gray-light mb-4">
            A 20&ndash;25 minute AI voice assessment finds exactly which sounds are costing you
            clarity at work. A focused 4-week pronunciation sprint drills those sounds specifically,
            with a measured re-test at week 2 and week 4 &mdash; so you can see the change, not just
            feel it.
          </p>
          <p className="text-base text-gray-light mb-8">
            Pronunciation methodology by LingoPure Inside. Run and billed by Global Buildtech
            Australia.
          </p>
          <Button href={CHECKOUT_URL} size="lg">
            See pricing &amp; start your assessment
          </Button>
        </div>
      </section>

      <section className="section bg-gray-dark">
        <div className="max-w-4xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12">
            <div>
              <h3 className="mb-3">Self-serve</h3>
              <p className="text-gray-light">
                The AI-assessed pronunciation sprint on its own &mdash; drills, practice, and
                week-2/week-4 re-tests. No tutor check-ins.
              </p>
            </div>
            <div>
              <h3 className="mb-3">Coached</h3>
              <p className="text-gray-light">
                Everything in self-serve, plus a LingoPure-certified tutor for periodic check-ins
                and checkpoint attestation.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="mb-6">Ready to find out what&apos;s holding you back?</h2>
          <Button href={CHECKOUT_URL} size="lg">
            Start now
          </Button>
        </div>
      </section>
    </>
  )
}
