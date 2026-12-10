import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CourseSessionBadge } from '@/components/own-your-stack/CourseSessionBadge'
import { CourseVoiceProvider } from '@/components/own-your-stack/CourseVoiceProvider'
import { getCourseAccess } from '@/lib/own-your-stack/access'

export const dynamic = 'force-dynamic'

const NAV = [
  { href: '/own-your-stack/modules', label: 'Modules' },
  { href: '/own-your-stack/progress', label: 'Progress' },
  { href: '/own-your-stack/settings', label: 'Settings' },
]

export default async function CourseLayout({ children }: { children: React.ReactNode }) {
  const access = await getCourseAccess()

  if (access.kind === 'signed-out') {
    redirect('/own-your-stack/signin')
  }

  if (access.kind === 'no-entitlement') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 sm:px-6">
        <p className="mb-3 font-medium text-accent">Own Your Stack</p>
        <h1 className="text-3xl">Your account is not enrolled yet.</h1>
        <p className="mt-4 text-gray-light">
          This course is sold through your advisor. Ask them to enrol the email you signed in with
          ({access.user?.email}), and this page will open.
        </p>
        <p className="mt-6">
          <Link href="/contact" className="text-accent underline underline-offset-4">
            Talk to us
          </Link>
        </p>
        <div className="mt-8">
          <CourseSessionBadge />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white md:flex">
      <aside className="border-b border-gray-border p-4 md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <Link href="/own-your-stack" className="text-sm font-semibold">
          Own Your Stack
        </Link>
        <nav className="mt-4 flex gap-4 text-sm md:flex-col md:gap-2">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="min-h-[44px] px-1 text-gray-light transition-colors hover:text-accent"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-4">
          <CourseSessionBadge />
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        {/* The Kira shape: Morgan sits at the top of the page, full-width, because talking to her
            IS the session. A side panel reads as an accessory and is easy to miss. */}
        <div className="p-4 sm:p-6">
          <div className="mx-auto w-full max-w-3xl">
            <CourseVoiceProvider />
          </div>
          <div className="mx-auto mt-8 w-full max-w-3xl min-w-0">{children}</div>
        </div>
      </main>
    </div>
  )
}
