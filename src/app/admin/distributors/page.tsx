// @explanatory-header-exempt — hand-built explanatory header (what this is / what to do / why).
import { supabaseAdmin } from '@/lib/supabase'
import { InviteDistributorForm } from './InviteDistributorForm'

export const metadata = { title: 'Distributors · Admin' }
export const dynamic = 'force-dynamic'

interface DistributorRow {
  id: string
  name: string
  contact_email: string | null
  stripe_account_id: string | null
  charges_enabled: boolean
  payouts_enabled: boolean
  status: string
  created_at: string
}

export default async function AdminDistributorsPage() {
  const { data } = await supabaseAdmin()
    .from('course_distributors')
    .select(
      'id, name, contact_email, stripe_account_id, charges_enabled, payouts_enabled, status, created_at'
    )
    .order('created_at', { ascending: false })

  const distributors = (data ?? []) as DistributorRow[]

  return (
    <div className="p-4 text-white sm:p-6">
      <header>
        <p className="mb-3 font-medium text-accent">Own Your Stack</p>
        <h1 className="text-2xl">Distributors</h1>
        <p className="mt-4 max-w-3xl text-gray-light">
          You onboard the distributor. They onboard their founders. Creating one here makes the
          Stripe account and the distributor record in one step; send them the onboarding link and
          they finish their own KYC.
        </p>
      </header>

      <section className="mt-8 max-w-3xl">
        <h2 className="text-lg">Invite a distributor</h2>
        <div className="mt-4">
          <InviteDistributorForm />
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg">Distributors</h2>
        {distributors.length === 0 ? (
          <p className="mt-2 text-sm text-gray-light">None yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {distributors.map((d) => (
              <li key={d.id} className="rounded-xl border border-gray-border bg-gray-dark p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{d.name}</p>
                    <p className="mt-1 break-all text-sm text-gray-light">{d.contact_email ?? '—'}</p>
                    <p className="mt-1 text-xs text-gray-light">
                      {d.stripe_account_id ?? 'no Stripe account'}
                    </p>
                  </div>
                  <span
                    className={`text-sm ${d.payouts_enabled ? 'text-accent' : 'text-orange'}`}
                  >
                    {d.payouts_enabled ? 'connected' : d.status}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
