'use client'

import { usePathname } from 'next/navigation'
import { SayFixWidget } from '@caistech/sayfix-embed'

/**
 * The global "Report a problem" pill. It sits over the bottom-right corner, which on the course
 * covers the voice control and the price on a phone. The course has Morgan for support, so the
 * pill is suppressed there and in the distributor portal.
 */
export function SiteSayFix() {
  const pathname = usePathname()

  if (pathname?.startsWith('/own-your-stack') || pathname?.startsWith('/distributor')) return null

  return <SayFixWidget repo="corporate-ai-solutions" />
}
