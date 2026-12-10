'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/own-your-stack/auth-client'

/**
 * The tester's front door on the course home.
 *
 * Signed out: links to the normal sign-in and sign-up pages.
 * Signed in: shows who they are, and signs them out so they can return at their own timing.
 * Session read is client-side — this is a badge, not an access gate. Gating lives server-side
 * against the entitlement (Phase 1), never here.
 */
export function CourseSessionBadge() {
  const [email, setEmail] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    let active = true
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return
        setEmail(data.user?.email ?? null)
        setLoading(false)
      })
      .catch(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [supabase])

  if (loading) return null

  if (!email) {
    return (
      <p className="mt-3 text-sm text-gray-light">
        Testing access?{' '}
        <Link href="/own-your-stack/signin" className="text-accent underline underline-offset-4">
          Sign in
        </Link>{' '}
        or{' '}
        <Link href="/own-your-stack/signup" className="text-accent underline underline-offset-4">
          create an account
        </Link>
        .
      </p>
    )
  }

  return (
    <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-light">
      <span>Signed in as {email}</span>
      <button
        type="button"
        onClick={async () => {
          await supabase.auth.signOut()
          router.refresh()
        }}
        className="min-h-[44px] rounded-lg border border-gray-border px-3 text-sm text-gray-light transition-colors hover:border-accent hover:text-accent"
      >
        Sign out
      </button>
    </p>
  )
}
