// @explanatory-header-exempt — hand-built explanatory header (what this is / what to do / why).
import Link from 'next/link'
import { CourseSessionBadge } from '@/components/own-your-stack/CourseSessionBadge'
import { getCourseAccess } from '@/lib/own-your-stack/access'
import { supabaseAdmin } from '@/lib/supabase'
import { updateNotifications } from './actions'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const access = await getCourseAccess()

  let notify = true
  if (access.studentId) {
    const { data } = await supabaseAdmin()
      .from('course_students')
      .select('notify_email')
      .eq('id', access.studentId)
      .maybeSingle()
    notify = (data?.notify_email as boolean | null) ?? true
  }

  return (
    <div className="space-y-10">
      <header>
        <p className="mb-3 font-medium text-accent">Settings</p>
        <h1 className="text-3xl">Your account.</h1>
        <p className="mt-4 max-w-2xl text-gray-light">
          The email you sign in with, how to reset your password, and whether we email you.
        </p>
      </header>

      <section>
        <h2 className="text-lg">Profile</h2>
        <p className="mt-2 text-sm text-gray-light">
          Email: <span className="text-white">{access.user?.email ?? '—'}</span>
        </p>
        <p className="mt-1 text-xs text-gray-light">
          This is the email your seat is matched to. To change it, email us.
        </p>
      </section>

      <section>
        <h2 className="text-lg">Password</h2>
        <p className="mt-2 text-sm text-gray-light">
          <Link
            href="/own-your-stack/forgot-password"
            className="text-accent underline underline-offset-4"
          >
            Send yourself a reset link
          </Link>
        </p>
      </section>

      <section>
        <h2 className="text-lg">Notifications</h2>
        <form action={updateNotifications} className="mt-3 space-y-4">
          <label className="flex min-h-[44px] items-center gap-3 text-sm text-gray-light">
            <input type="checkbox" name="notify_email" defaultChecked={notify} className="h-5 w-5" />
            Email me when a session is ready for a check.
          </label>
          <button
            type="submit"
            className="min-h-[44px] rounded-lg bg-accent px-4 text-sm font-bold text-black transition-colors hover:bg-white"
          >
            Save
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg">Account</h2>
        <div className="mt-3 space-y-3">
          <CourseSessionBadge />
          <p className="text-sm text-gray-light">
            To delete your account and its course progress,{' '}
            <a
              href="mailto:dennis@corporateaisolutions.com?subject=Delete%20my%20Own%20Your%20Stack%20account"
              className="text-accent underline underline-offset-4"
            >
              ask us
            </a>
            . We confirm by email before anything is removed.
          </p>
        </div>
      </section>
    </div>
  )
}
