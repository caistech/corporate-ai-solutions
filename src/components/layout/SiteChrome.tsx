'use client'

import { usePathname } from 'next/navigation'

// The public marketing chrome (header / footer / marketing voice agent) is noise on the
// operator-only /admin surface — it stacks a second nav above the cockpit's own AdminNav and
// pushes the tool down. This wrapper hides whatever it wraps on /admin routes, which carry
// their own chrome (AdminNav + the in-context CockpitClarifier). Naive-tester finding,
// 2026-05-27 (Anneke: "two navs stacked… I'd drop the marketing chrome entirely behind /admin").
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  // The course's authenticated routes carry their own sidebar and coach panel; the marketing
  // header/footer above them would be a second nav (the same finding as /admin). The public
  // course landing and the auth pages keep the marketing chrome.
  const isCourseSurface = ['/own-your-stack/modules', '/own-your-stack/progress', '/own-your-stack/settings'].some(
    (path) => pathname?.startsWith(path)
  )
  const isDistributorSurface = pathname?.startsWith('/distributor')

  if (pathname?.startsWith('/admin') || isCourseSurface || isDistributorSurface) return null
  return <>{children}</>
}

export default SiteChrome
