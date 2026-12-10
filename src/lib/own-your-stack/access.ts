import type { User } from '@supabase/supabase-js'
import { createClient } from './auth-server'
import { supabaseAdmin } from '@/lib/supabase'

export type CourseProduct = 'own' | 'control'
export type AccessKind = 'signed-out' | 'no-entitlement' | 'beta' | 'entitled'

export interface CourseAccess {
  user: User | null
  kind: AccessKind
  products: CourseProduct[]
  studentId?: string
}

/**
 * Resolve the founder's access. Entitlement first; otherwise a beta allowlist.
 *
 * `OYS_BETA_EMAILS` is a comma-separated allowlist. When it is set, only those emails get beta
 * access. When it is unset, any signed-in user gets beta access — the pre-launch posture while
 * the distributor portal and Stripe are not yet in place. Set it before paid sales begin.
 */
export async function getCourseAccess(): Promise<CourseAccess> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { user: null, kind: 'signed-out', products: [] }

  const admin = supabaseAdmin()
  const email = (user.email ?? '').trim()

  const { data: byUser } = await admin
    .from('course_entitlements')
    .select('product, status')
    .eq('student_user_id', user.id)
    .eq('status', 'active')

  let entitlements = byUser ?? []

  if (email) {
    const { data: byEmail } = await admin
      .from('course_entitlements')
      .select('product, status')
      .eq('email', email)
      .eq('status', 'active')
    entitlements = [...entitlements, ...(byEmail ?? [])]
  }

  const products = Array.from(
    new Set(entitlements.map((e) => e.product as CourseProduct))
  )

  if (products.length > 0) {
    const studentId = await ensureStudent(user.id, email || null)
    return { user, kind: 'entitled', products, studentId }
  }

  const allowlist = (process.env.OYS_BETA_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)

  const isBeta = allowlist.length === 0 || allowlist.includes(email.toLowerCase())

  if (isBeta) {
    const studentId = await ensureStudent(user.id, email || null)
    return { user, kind: 'beta', products: ['own', 'control'], studentId }
  }

  return { user, kind: 'no-entitlement', products: [] }
}

async function ensureStudent(userId: string, email: string | null): Promise<string | undefined> {
  const admin = supabaseAdmin()
  const { data, error } = await admin
    .from('course_students')
    .upsert({ user_id: userId, email }, { onConflict: 'user_id' })
    .select('id')
    .single()

  if (error) {
    console.error('[own-your-stack/access] ensureStudent failed:', error.message)
    return undefined
  }

  return data?.id as string | undefined
}
