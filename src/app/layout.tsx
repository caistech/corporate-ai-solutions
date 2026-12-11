import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import Link from 'next/link'
import { CorporateHeader } from '@/components/corporate/CorporateHeader'
import { CorporateFooter } from '@/components/corporate/CorporateFooter'
import { VoiceAgent } from '@/components/voice/VoiceAgent'
import { SiteChrome } from '@/components/layout/SiteChrome'
import { SiteSayFix } from '@/components/layout/SiteSayFix'
import { NAV_ITEMS, FOOTER_LINKS } from '@/lib/constants'
import { SpeedInsights } from '@vercel/speed-insights/next'
import '@/styles/globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: {
    default: 'Corporate AI Solutions | The Factory That Builds AI Companies',
    template: '%s | Corporate AI Solutions',
  },
  description: 'Inspectable, runnable AI products built by one operator. Clone one and run it in ~10 minutes — then hire the person who built all of them. Available for contract builds.',
  openGraph: {
    type: 'website',
    locale: 'en_AU',
    url: 'https://corporate-ai-solutions.vercel.app',
    siteName: 'Corporate AI Solutions',
    title: 'Corporate AI Solutions | The Factory That Builds AI Companies',
    description: 'Don\'t take the count on faith — clone one and run it. Open, BYOK AI products built by one operator, on your keys and your infra. Available for contract builds.',
  },
}

// Next.js injects a default viewport meta, but it is declared here explicitly for two reasons:
// it is what `portfolio-gate`'s responsive audit (#2) checks for, and an explicit declaration is
// the one that survives someone later adding a custom `<head>` — at which point the default stop
// being obvious. `width=device-width, initial-scale=1` is the floor PRODUCT_STANDARDS §1 sets.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className={`${inter.className} min-h-screen flex flex-col`}>
        <SiteChrome>
          <CorporateHeader
            productName="Corporate AI Solutions"
            productAcronym="CA"
            navItems={NAV_ITEMS}
            theme="dark"
            LinkComponent={Link}
            rightContent={
              <Link
                href="/admin/login"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 no-underline transition-colors hover:border-slate-500 hover:text-white"
              >
                Admin Login
              </Link>
            }
          />
        </SiteChrome>
        <main className="flex-grow">{children}</main>
        <SiteSayFix />
        <SiteChrome>
          <CorporateFooter
            productName="Corporate AI Solutions"
            theme="dark"
            extraLinks={FOOTER_LINKS}
          />
          <VoiceAgent />
        </SiteChrome>
        {/* Real-user Core Web Vitals. The synthetic probes on /admin/monitoring answer "is it up and
            how fast from outside"; this answers "how fast was it for the person who used it". */}
        <SpeedInsights />
      </body>
    </html>
  )
}
