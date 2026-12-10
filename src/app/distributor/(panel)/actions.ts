'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getDistributorForCurrentUser } from '@/lib/distributor/auth'
import { createOnboardingLink, createSeatCheckout } from '@/lib/distributor/connect'
import { supabaseAdmin } from '@/lib/supabase'
import { OYS_PLANS, type OysPlanKey } from '@/lib/own-your-stack/pricing'

/** Send the distributor to Stripe to finish (or refresh) onboarding. */
export async function startConnectOnboarding(): Promise<void> {
  const access = await getDistributorForCurrentUser()
  if (!access?.distributor.stripe_account_id) return
  const url = await createOnboardingLink(access.distributor.stripe_account_id)
  redirect(url)
}

export interface InviteResult {
  ok: boolean
  message: string
  checkoutUrl?: string
}

/**
 * Create one founder seat and its Checkout Session on the distributor's account.
 * The seat row is written first so the session metadata can carry its id; if Stripe rejects the
 * session, the seat is revoked rather than left as a phantom invite.
 */
export async function inviteFounder(formData: FormData): Promise<InviteResult> {
  const access = await getDistributorForCurrentUser()
  if (!access) return { ok: false, message: 'Sign in as a distributor first.' }

  const distributor = access.distributor
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const plan = String(formData.get('plan') ?? 'own') as OysPlanKey
  const price = OYS_PLANS[plan]

  if (!email.includes('@') || !price) {
    return { ok: false, message: 'Enter a valid email and choose a product.' }
  }
  if (!distributor.stripe_account_id) {
    return { ok: false, message: 'Stripe is not connected yet. Contact the platform owner.' }
  }
  if (!distributor.payouts_enabled) {
    return {
      ok: false,
      message: 'Stripe onboarding is not finished. Complete it before inviting founders.',
    }
  }

  const admin = supabaseAdmin()

  const { data: seat, error } = await admin
    .from('course_entitlements')
    .insert({
      distributor_id: distributor.id,
      email,
      product: plan,
      status: 'invited',
      price_cents: price.retailCents,
      currency: price.currency,
      tax_basis: price.taxBasis,
      distributor_share_cents: price.distributorShareCents,
      voice_minutes_allowance: price.voiceAllowanceMinutes,
    })
    .select('id')
    .single()

  if (error || !seat) {
    console.error('[distributor] seat insert failed:', error?.message)
    return { ok: false, message: 'Could not create the seat. Try again.' }
  }

  try {
    const { url, sessionId } = await createSeatCheckout({
      stripeAccountId: distributor.stripe_account_id,
      plan,
      founderEmail: email,
      distributorId: distributor.id,
      entitlementId: seat.id,
    })

    if (!url || !sessionId) throw new Error('Stripe returned no checkout URL')

    await admin.from('course_entitlements').update({ stripe_session_id: sessionId }).eq('id', seat.id)
    revalidatePath('/distributor')

    return {
      ok: true,
      message: `Seat created. Send this link to ${email} — they sign up with that same email.`,
      checkoutUrl: url,
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'unknown error'
    console.error('[distributor] checkout failed:', detail)
    await admin.from('course_entitlements').update({ status: 'revoked' }).eq('id', seat.id)
    return {
      ok: false,
      message: `Stripe could not create the checkout: ${detail}. If it mentions tax, enable Stripe Tax on your account.`,
    }
  }
}
