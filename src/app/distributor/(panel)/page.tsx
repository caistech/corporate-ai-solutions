// @explanatory-header-exempt — hand-built explanatory header (what this is / what to do / why).
import { getDistributorForCurrentUser } from '@/lib/distributor/auth'
import { readAccountStatus, retrieveCheckoutUrl } from '@/lib/distributor/connect'
import { supabaseAdmin } from '@/lib/supabase'
import { OYS_PLANS, formatPlanPrice } from '@/lib/own-your-stack/pricing'
import { InviteFounderForm } from './InviteFounderForm'
import { startConnectOnboarding } from './actions'

export const dynamic = 'force-dynamic'

interface SeatRow {
  id: string
  email: string | null
  product: string
  status: string
  stripe_session_id: string | null
  invited_at: string
}

export default async function DistributorPortfolioPage() {
  const access = await getDistributorForCurrentUser()
  if (!access) return null

  let distributor = access.distributor
  const admin = supabaseAdmin()

  // Keep the stored Connect status honest: read it from Stripe on each load.
  if (distributor.stripe_account_id) {
    try {
      const status = await readAccountStatus(distributor.stripe_account_id)
      if (
        status.charges_enabled !== distributor.charges_enabled ||
        status.payouts_enabled !== distributor.payouts_enabled
      ) {
        await admin
          .from('course_distributors')
          .update({ ...status, status: status.payouts_enabled ? 'active' : 'invited' })
          .eq('id', distributor.id)
        distributor = { ...distributor, ...status }
      }
    } catch (error) {
      console.error('[distributor] account status read failed:', error)
    }
  }

  const { data: seats } = await admin
    .from('course_entitlements')
    .select('id, email, product, status, stripe_session_id, invited_at')
    .eq('distributor_id', distributor.id)
    .order('invited_at', { ascending: false })

  // Re-show the pay link for seats still awaiting payment.
  const payLinks = new Map<string, string>()
  if (distributor.stripe_account_id) {
    for (const seat of (seats ?? []) as SeatRow[]) {
      if (seat.status === 'invited' && seat.stripe_session_id) {
        const url = await retrieveCheckoutUrl(distributor.stripe_account_id, seat.stripe_session_id)
        if (url) payLinks.set(seat.id, url)
      }
    }
  }

  const connected = Boolean(distributor.stripe_account_id && distributor.payouts_enabled)
  const own = OYS_PLANS.own
  const control = OYS_PLANS.control

  return (
    <div className="space-y-10">
      <header>
        <p className="mb-3 font-medium text-accent">Portfolio</p>
        <h1 className="text-2xl">Your founders, your relationship.</h1>
        <p className="mt-4 max-w-3xl text-gray-light">
          You buy seats and on-sell them to your founders. Each founder pays through your Stripe
          account; the platform takes its fixed share and the rest is yours. The founder signs up
          with the email you invite — that is how the course finds them.
        </p>
      </header>

      <section className="rounded-2xl border border-gray-border bg-gray-dark p-5">
        <h2 className="text-lg">Stripe</h2>
        {connected ? (
          <p className="mt-2 text-sm text-accent">Connected — you can take payments and receive payouts.</p>
        ) : distributor.stripe_account_id ? (
          <div className="mt-2 space-y-3">
            <p className="text-sm text-orange">
              Onboarding is not finished. You cannot invite founders until Stripe can pay you out.
            </p>
            <form action={startConnectOnboarding}>
              <button
                type="submit"
                className="min-h-[44px] rounded-lg bg-orange px-4 text-sm font-bold text-white"
              >
                Complete Stripe onboarding
              </button>
            </form>
          </div>
        ) : (
          <p className="mt-2 text-sm text-orange">
            No Stripe account is linked yet. Ask the platform owner to create one.
          </p>
        )}
      </section>

      <section>
        <h2 className="text-lg">The price set</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {[own, control].map((plan) => (
            <div key={plan.key} className="rounded-xl border border-gray-border bg-gray-dark p-5">
              <p className="text-sm font-medium text-accent">{formatPlanPrice(plan)}</p>
              <p className="mt-1 font-medium">{plan.name}</p>
              <p className="mt-2 text-sm text-gray-light">
                Your share per seat:{' '}
                <span className="text-white">
                  {(plan.distributorShareCents / 100).toLocaleString('en-US', {
                    style: 'currency',
                    currency: plan.currency,
                  })}
                </span>
              </p>
              <p className="mt-1 text-xs text-gray-light">Price is set by the platform. Tax is extra.</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg">Invite a founder</h2>
        <p className="mt-1 text-sm text-gray-light">
          We create the seat and a payment link on your Stripe account. Send the link to the founder;
          they pay and sign up with the same email.
        </p>
        <div className="mt-4 max-w-xl">
          {connected ? (
            <InviteFounderForm />
          ) : (
            <p className="text-sm text-gray-light">Finish Stripe onboarding to invite founders.</p>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg">Seats</h2>
        {(seats ?? []).length === 0 ? (
          <p className="mt-2 text-sm text-gray-light">No seats yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {(seats as SeatRow[]).map((seat) => (
              <li key={seat.id} className="rounded-xl border border-gray-border bg-gray-dark p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-all font-medium">{seat.email ?? '—'}</p>
                    <p className="mt-1 text-sm text-gray-light">
                      {OYS_PLANS[seat.product as 'own' | 'control']?.name ?? seat.product}
                    </p>
                  </div>
                  <span
                    className={`text-sm ${seat.status === 'active' ? 'text-accent' : 'text-gray-light'}`}
                  >
                    {seat.status}
                  </span>
                </div>
                {payLinks.get(seat.id) && (
                  <input
                    readOnly
                    value={payLinks.get(seat.id)}
                    onFocus={(e) => e.currentTarget.select()}
                    className="mt-3 min-h-[44px] w-full rounded-lg border border-gray-border bg-black px-3 text-sm text-white"
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
