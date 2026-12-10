import type { Metadata } from 'next'

/**
 * Every route under /own-your-stack carries the product name in the tab. The auth pages are
 * client components and cannot export metadata; without this parent they inherited the CAS
 * default ("The Factory That Builds AI Companies") exactly where a customer is signing in.
 */
export const metadata: Metadata = {
  title: 'Own Your Stack',
}

export default function OwnYourStackLayout({ children }: { children: React.ReactNode }) {
  return children
}
