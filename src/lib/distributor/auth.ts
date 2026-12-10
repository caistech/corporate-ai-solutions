import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/own-your-stack/auth-server'
import { supabaseAdmin } from '@/lib/supabase'

export interface DistributorRow {
  id: string
  name: string
  contact_email: string | null
  owner_user_id: string | null
  stripe_account_id: string | null
  charges_enabled: boolean
  payouts_enabled: boolean
}

/**
 * Resolve the signed-in user's distributor by the contact email the operator invited.
 * The first successful match binds `owner_user_id`, so later RLS and the row agree.
 */
export async function getDistributorForCurrentUser(): Promise<{
  user: User
  distributor: DistributorRow
} | null> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user?.email) return null

  const admin = supabaseAdmin()
  const { data, error } = await admin
    .from('course_distributors')
    .select(
      'id, name, contact_email, owner_user_id, stripe_account_id, charges_enabled, payouts_enabled'
    )
    .ilike('contact_email', user.email.trim())
    .maybeSingle()

  if (error || !data) return null

  if (!data.owner_user_id) {
    await admin.from('course_distributors').update({ owner_user_id: user.id }).eq('id', data.id)
  }

  return { user, distributor: data as DistributorRow }
}
