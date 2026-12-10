'use server'

import { revalidatePath } from 'next/cache'
import { createConnectAccount, createOnboardingLink } from '@/lib/distributor/connect'
import { supabaseAdmin } from '@/lib/supabase'

export interface InviteDistributorResult {
  ok: boolean
  message: string
  onboardingUrl?: string
}

/**
 * Operator-only (enforced by the /admin middleware). Creates the distributor row AND its Stripe
 * Express account, so the on-sell relationship exists before any founder is invited.
 */
export async function inviteDistributor(formData: FormData): Promise<InviteDistributorResult> {
  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim().toLowerCase()

  if (!name || !email.includes('@')) {
    return { ok: false, message: 'Name and email are required.' }
  }

  const admin = supabaseAdmin()
  let accountId: string | null = null

  try {
    accountId = await createConnectAccount(email, name)

    const { error } = await admin.from('course_distributors').insert({
      name,
      contact_email: email,
      stripe_account_id: accountId,
      status: 'invited',
    })

    if (error) throw new Error(error.message)

    const url = await createOnboardingLink(accountId)
    revalidatePath('/admin/distributors')

    return {
      ok: true,
      message: `Distributor created. Send them the Stripe onboarding link.`,
      onboardingUrl: url,
    }
  } catch (err) {
    console.error('[admin/distributors] invite failed:', err)
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Could not create the distributor.',
    }
  }
}
