/**
 * The only place an Own Your Stack price exists.
 *
 * Every surface derives from here — this page, the distributor portal, the
 * Checkout Session and the entitlement snapshot. Never a literal "$79" or
 * "$99" in a component. When the price moves, it moves once.
 */
export type OysPlanKey = 'own' | 'control'

export interface OysPlan {
  key: OysPlanKey
  name: string
  stage: 1 | 2
  retailCents: number
  currency: 'USD'
  taxBasis: 'excl'
  distributorShareCents: number
  voiceAllowanceMinutes: number
  summary: string
}

export const OYS_PLANS: Record<OysPlanKey, OysPlan> = {
  own: {
    key: 'own',
    name: 'Own Your Stack',
    stage: 1,
    retailCents: 7900,
    currency: 'USD',
    taxBasis: 'excl',
    distributorShareCents: 3950,
    voiceAllowanceMinutes: 90,
    summary:
      'Your source in a repo you own, with your own coding harness on it — while your builder keeps running your app.',
  },
  control: {
    key: 'control',
    name: 'Control Your Stack',
    stage: 2,
    retailCents: 9900,
    currency: 'USD',
    taxBasis: 'excl',
    distributorShareCents: 4950,
    voiceAllowanceMinutes: 90,
    summary:
      'Deploy from your repo, hold your own secrets and data, move the domain, and leave the builder.',
  },
}

/** "USD $79 + tax" — the qualifier is part of the price, never added by a page. */
export function formatPlanPrice(plan: OysPlan): string {
  const amount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: plan.currency,
    maximumFractionDigits: 0,
  }).format(plan.retailCents / 100)

  const qualifier = plan.taxBasis === 'excl' ? ' + tax' : ''
  return `${plan.currency} ${amount}${qualifier}`
}
