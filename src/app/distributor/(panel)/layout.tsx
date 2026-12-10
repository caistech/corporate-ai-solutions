import Link from 'next/link'
import { CourseSessionBadge } from '@/components/own-your-stack/CourseSessionBadge'
import { getDistributorForCurrentUser } from '@/lib/distributor/auth'

export const dynamic = 'force-dynamic'

export default async function DistributorPanelLayout({ children }: { children: React.ReactNode }) {
  // Signed-out is handled in middleware; this catches a signed-in non-distributor.
  const access = await getDistributorForCurrentUser()

  if (!access) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 sm:px-6">
        <p className="mb-3 font-medium text-orange">Distributor portal</p>
        <h1 className="text-2xl">This account is not a distributor.</h1>
        <p className="mt-4 text-gray-light">
          Sign in with the email your adviser invited. If that is the email you used, ask them to
          check the name on the distributor record.
        </p>
        <div className="mt-6">
          <CourseSessionBadge />
        </div>
        <p className="mt-4">
          <Link href="/distributor/login" className="text-accent underline underline-offset-4">
            Back to sign in
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white md:flex">
      <aside className="border-b border-gray-border p-4 md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <p className="text-sm font-semibold">Distributor portal</p>
        <p className="mt-1 text-xs text-gray-light">{access.distributor.name}</p>
        <nav className="mt-4 flex gap-4 text-sm md:flex-col md:gap-2">
          <Link
            href="/distributor"
            className="min-h-[44px] px-1 text-gray-light transition-colors hover:text-accent"
          >
            Portfolio
          </Link>
        </nav>
        <div className="mt-4">
          <CourseSessionBadge />
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
    </div>
  )
}
