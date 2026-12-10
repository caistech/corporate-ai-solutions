import Stripe from 'stripe'
import { OYS_PLANS, type OysPlanKey } from '@/lib/own-your-stack/pricing'

/** One Stripe client for the platform account. Direct charges are created ON the connected account. */
export function stripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error('STRIPE_SECRET_KEY is not configured')
  return new Stripe(key, { apiVersion: '2023-10-16' })
}

export function appBaseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || 'https://corporate-ai-solutions.vercel.app'
}

/** A distributor is a connected Express account: they are the merchant of record for their founders. */
export async function createConnectAccount(email: string, name: string): Promise<string> {
  const account = await stripeClient().accounts.create({
    type: 'express',
    country: 'AU',
    email,
    business_profile: { name },
    capabilities: {
      card_payments: { requested: true },
      transfers: { requested: true },
    },
  })
  return account.id
}

export async function createOnboardingLink(accountId: string): Promise<string> {
  const link = await stripeClient().accountLinks.create({
    account: accountId,
    type: 'account_onboarding',
    refresh_url: `${appBaseUrl()}/distributor?connect=refresh`,
    return_url: `${appBaseUrl()}/distributor?connect=return`,
  })
  return link.url
}

export async function readAccountStatus(
  accountId: string
): Promise<{ charges_enabled: boolean; payouts_enabled: boolean }> {
  const account = await stripeClient().accounts.retrieve(accountId)
  return {
    charges_enabled: Boolean(account.charges_enabled),
    payouts_enabled: Boolean(account.payouts_enabled),
  }
}

/**
 * One founder seat, charged on the distributor's account.
 *
 * The application fee is the platform's fixed share (the ex-tax amount), never a percentage of
 * the total — tax is the distributor's as merchant of record and must not be split. `automatic_tax`
 * requires Stripe Tax enabled on the CONNECTED account; if it is not, Stripe rejects the session
 * and the portal shows that error rather than quietly selling without tax.
 */
export async function createSeatCheckout(args: {
  stripeAccountId: string
  plan: OysPlanKey
  founderEmail: string
  distributorId: string
  entitlementId: string
}): Promise<{ url: string; sessionId: string }> {
  const plan = OYS_PLANS[args.plan]

  const session = await stripeClient().checkout.sessions.create(
    {
      mode: 'payment',
      customer_email: args.founderEmail,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: plan.currency.toLowerCase(),
            unit_amount: plan.retailCents,
            product_data: { name: plan.name },
          },
        },
      ],
      payment_intent_data: { application_fee_amount: plan.distributorShareCents },
      // `customer_update` is only valid with an existing Customer; Checkout collects the
      // address for automatic tax when this is required.
      automatic_tax: { enabled: true },
      billing_address_collection: 'required',
      success_url: `${appBaseUrl()}/own-your-stack?paid=1`,
      cancel_url: `${appBaseUrl()}/own-your-stack`,
      metadata: {
        distributor_id: args.distributorId,
        entitlement_id: args.entitlementId,
        plan: args.plan,
      },
    },
    { stripeAccount: args.stripeAccountId }
  )

  return { url: session.url ?? '', sessionId: session.id }
}

/** The pay link for a seat already created, so the portal can re-show it. */
export async function retrieveCheckoutUrl(
  stripeAccountId: string,
  sessionId: string
): Promise<string | null> {
  try {
    const session = await stripeClient().checkout.sessions.retrieve(sessionId, {
      stripeAccount: stripeAccountId,
    })
    return session.url ?? null
  } catch {
    return null
  }
}
