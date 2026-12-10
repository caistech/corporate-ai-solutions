import { NextResponse, type NextRequest } from 'next/server'
import type Stripe from 'stripe'
import { stripeClient } from '@/lib/distributor/connect'
import { supabaseAdmin } from '@/lib/supabase'

/**
 * Connect webhook. Events arrive from connected accounts; `event.account` identifies the
 * distributor. Signature verification is mandatory — an unset secret refuses, never skips.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_CONNECT_WEBHOOK_SECRET
  if (!secret) {
    console.error('[connect-webhook] STRIPE_CONNECT_WEBHOOK_SECRET not configured')
    return NextResponse.json({ error: 'webhook not configured' }, { status: 500 })
  }

  const signature = request.headers.get('stripe-signature')
  if (!signature) return NextResponse.json({ error: 'missing signature' }, { status: 400 })

  const rawBody = await request.text()

  let event: Stripe.Event
  try {
    event = stripeClient().webhooks.constructEvent(rawBody, signature, secret)
  } catch (err) {
    console.error('[connect-webhook] signature verification failed:', err)
    return NextResponse.json({ error: 'invalid signature' }, { status: 400 })
  }

  const admin = supabaseAdmin()

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const entitlementId = session.metadata?.entitlement_id

    if (entitlementId) {
      const paymentIntent =
        typeof session.payment_intent === 'string'
          ? session.payment_intent
          : session.payment_intent?.id ?? null

      const { error } = await admin
        .from('course_entitlements')
        .update({
          status: 'active',
          granted_at: new Date().toISOString(),
          stripe_payment_intent_id: paymentIntent,
        })
        .eq('id', entitlementId)
        .in('status', ['invited', 'paid'])

      if (error) {
        console.error('[connect-webhook] entitlement activation failed:', error.message)
        return NextResponse.json({ error: 'not activated' }, { status: 500 })
      }
    }
  }

  if (event.type === 'account.updated') {
    const account = event.data.object as Stripe.Account
    const accountId = event.account ?? account.id

    if (accountId) {
      const { error } = await admin
        .from('course_distributors')
        .update({
          charges_enabled: Boolean(account.charges_enabled),
          payouts_enabled: Boolean(account.payouts_enabled),
          status: account.payouts_enabled ? 'active' : 'invited',
        })
        .eq('stripe_account_id', accountId)

      if (error) console.error('[connect-webhook] account update failed:', error.message)
    }
  }

  return NextResponse.json({ received: true })
}
