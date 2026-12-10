import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'

// Methodology API routes that carry their OWN auth (HMAC / token) and must NOT be
// cookie-gated — gating them would 401 the inbound webhook and break the loop.
// /sync is the Connexions HMAC return-leg (X-Methodology-Signature).
const API_EXEMPT = ['/api/methodology/sync']

function isOperator(email: string | undefined | null): boolean {
  const allow = (process.env.ADMIN_EMAILS || 'mcmdennis@gmail.com,dennis@corporateaisolutions.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  return allow.includes((email || '').toLowerCase())
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const isApi = pathname.startsWith('/api/methodology')

  // Externally-authed routes short-circuit BEFORE the session lookup — they have no
  // operator cookie and run on their own auth (e.g. the /sync HMAC webhook).
  if (isApi && API_EXEMPT.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return NextResponse.next()
  }

  const response = NextResponse.next({ request: { headers: request.headers } })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        // Write to the SAME response; never recreate it per call. Recreating dropped every
        // cookie but the last when getUser() refreshes the chunked auth token → the user was
        // bounced to login on refresh. (Reference fix: pipeline middleware @ 88e6948.)
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options })
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Operator-only methodology API: these fire real outreach + API cost (validate,
  // pools/launch), mutate decisions (PATCH), or incur LLM cost (propose / pools/assess /
  // score). The matcher previously excluded /api, leaving them OPEN — an unauthed caller
  // who knew a slug could fire real InvestorPilot outreach. Respond with JSON (never an
  // HTML login redirect) since the callers are fetch / programmatic.
  if (isApi) {
    if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    if (!isOperator(user.email)) return NextResponse.json({ error: 'Operator access required' }, { status: 403 })
    return response
  }

  // The distributor portal. Auth pages stay reachable; everything else needs a session.
  // Whether the account is a distributor is checked in the layout, which can query the DB.
  if (pathname.startsWith('/distributor')) {
    const isDistributorAuth =
      pathname === '/distributor/login' ||
      pathname === '/distributor/signup' ||
      pathname === '/distributor/forgot-password' ||
      pathname.startsWith('/distributor/auth/')

    if (isDistributorAuth) return response

    if (!user) {
      const url = request.nextUrl.clone()
      url.pathname = '/distributor/login'
      return NextResponse.redirect(url)
    }

    return response
  }

  // The course's authenticated routes. Gate them HERE, not in the layout: a redirect thrown in a
  // nested layout is delivered as a meta refresh after the page shell has already rendered (200
  // with content, then a 1-second jump), which is not a gate. Middleware runs before any render.
  const isCourse = pathname.startsWith('/own-your-stack/modules') || pathname.startsWith('/own-your-stack/progress')
  if (isCourse && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/own-your-stack/signin'
    return NextResponse.redirect(url)
  }

  const isLogin = pathname === '/pipeline/login'
  const isAdminLogin = pathname === '/admin/login'
  const isCallback = pathname.startsWith('/pipeline/auth/')
  const isAdminCallback = pathname.startsWith('/admin/pipeline/auth/')
  const isAdmin = pathname.startsWith('/admin')
  // /portfolio-admin sits at the domain root (outside /admin) but is operator-only in exactly
  // the same way — the CAIS entity-level control plane over every project (Kira, F2K-Checkpoint,
  // etc.), not a marketing surface. Reuses the SAME /admin/login rather than a third login flow.
  const isPortfolioAdmin = pathname.startsWith('/portfolio-admin')
  const isOperatorGated = isAdmin || isPortfolioAdmin

  // Unauthenticated → the CORRECT login (PRODUCT_STANDARDS §8.5 dual-auth): admin/portfolio-admin
  // paths go to the admin login, user paths to the user login. Covers /admin/* + /portfolio-admin/*
  // + /pipeline/* (the methodology cockpit fires real outreach + API cost, so an open surface is a
  // live exposure). The login pages + the magic-link callbacks are exempt — they must be reachable
  // to authenticate.
  if (!isLogin && !isAdminLogin && !isCallback && !isAdminCallback && !user) {
    const url = request.nextUrl.clone()
    url.pathname = isOperatorGated ? '/admin/login' : '/pipeline/login'
    return NextResponse.redirect(url)
  }

  // /admin/* and /portfolio-admin/* are operator-only: a logged-in user must also be on the admin
  // allowlist. Send an authed non-operator to the admin login with a denied flag so they get a
  // CLEAR "no admin access" message (not a silent bounce to the marketing homepage — a dead end
  // for a signed-in user). The admin login itself is exempt (the isAdminLogin clause below routes
  // an already-authed user onward).
  if (isOperatorGated && !isAdminLogin && user && !isOperator(user.email)) {
    const url = request.nextUrl.clone()
    url.pathname = '/admin/login'
    url.search = ''
    url.searchParams.set('denied', '1')
    return NextResponse.redirect(url)
  }

  // Already authenticated on a login page → onward. Admin login → the /admin control panel for an
  // operator; user login → the user welcome surface.
  if (isLogin && user) {
    const url = request.nextUrl.clone()
    url.pathname = '/pipeline/welcome'
    url.search = ''
    return NextResponse.redirect(url)
  }
  if (isAdminLogin && user) {
    if (isOperator(user.email)) {
      const url = request.nextUrl.clone()
      url.pathname = '/admin'
      url.search = ''
      return NextResponse.redirect(url)
    }
    // Authed non-operator: PARK on the admin login (to render the access-denied banner) ONLY when we
    // deliberately routed them here with ?denied=1; otherwise send them to their real user home
    // (never the marketing page). This avoids a redirect loop while still showing a clear message.
    if (request.nextUrl.searchParams.get('denied') !== '1') {
      const url = request.nextUrl.clone()
      url.pathname = '/pipeline/welcome'
      url.search = ''
      return NextResponse.redirect(url)
    }
    // denied=1 + non-operator → fall through and render /admin/login with the banner.
  }

  return response
}

export const config = {
  matcher: [
    '/pipeline/:path*',
    '/admin/:path*',
    '/portfolio-admin/:path*',
    '/api/methodology/:path*',
    '/own-your-stack/modules/:path*',
    '/own-your-stack/progress/:path*',
    '/distributor/:path*',
  ],
}
