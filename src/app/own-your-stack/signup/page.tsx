// @explanatory-header-exempt — auth surface (login / signup / password flows are self-explanatory by web convention)
'use client'

import { AuthForm } from '@caistech/corporate-components'
import { createBrowserClient } from '@supabase/ssr'

/** Create an account. The tester then confirms the email and signs in normally. */
export default function SignUpPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16 sm:px-6">
      <div className="w-full">
        <AuthForm
          mode="signup"
          supabaseUrl={process.env.NEXT_PUBLIC_SUPABASE_URL!}
          supabaseAnonKey={process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}
          createBrowserClient={createBrowserClient}
          brandName="Own Your Stack"
          redirectTo="/own-your-stack"
          loginPath="/own-your-stack/signin"
          callbackPath="/own-your-stack/auth/callback"
          termsPath="/terms"
          privacyPath="/privacy"
        />
      </div>
    </div>
  )
}
