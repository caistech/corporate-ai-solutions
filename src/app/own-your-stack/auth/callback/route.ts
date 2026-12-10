import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/own-your-stack/auth-server'

/**
 * Auth callback for email confirmation, magic links and password resets.
 * Exchanges the code for a session, then sends the tester to the course home.
 * Errors go back to sign-in with a generic flag — never a raw provider message in the URL.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')

  if (code) {
    const supabase = createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) {
      console.error('[own-your-stack/auth/callback] exchange failed:', error.message)
      const failUrl = new URL('/own-your-stack/signin', request.url)
      failUrl.searchParams.set('error', 'auth_failed')
      return NextResponse.redirect(failUrl)
    }
  }

  return NextResponse.redirect(new URL('/own-your-stack', request.url))
}
