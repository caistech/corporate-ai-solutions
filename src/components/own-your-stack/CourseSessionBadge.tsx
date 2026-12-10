'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/own-your-stack/auth-client'

/**
 * The tester's front door on the course home.
 *
 * Signed out: links to the normal sign-in and sign-up pages.
 * Signed in: shows who they are, a direct way into the course, and a sign-out so they can return
 * at their own timing. Session read is client-side — this is a badge, not an access gate.
 */
export function CourseSessionBadge() {
  const [email, setEmail] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()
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

  const onCourseSite = pathname?.startsWith('/own-your-stack') ?? false

  return (
    <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-light">
      <span>Signed in as {email}</span>
      {onCourseSite && (
        <Link
          href="/own-your-stack/modules"
          className="inline-flex min-h-[44px] items-center rounded-lg bg-accent px-3 text-sm font-bold text-black transition-colors hover:bg-white"
        >
          Go to your course
        </Link>
      )}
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
