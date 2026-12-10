import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/own-your-stack/auth-server'

export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')

  if (code) {
    const supabase = createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) {
      console.error('[distributor/auth/callback] exchange failed:', error.message)
      const failUrl = new URL('/distributor/login', request.url)
      failUrl.searchParams.set('error', 'auth_failed')
      return NextResponse.redirect(failUrl)
    }
  }

  return NextResponse.redirect(new URL('/distributor', request.url))
}
