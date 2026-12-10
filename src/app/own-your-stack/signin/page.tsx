// @explanatory-header-exempt — auth surface (login / signup / password flows are self-explanatory by web convention)
'use client'

import { AuthForm } from '@caistech/corporate-components'
import { createBrowserClient } from '@supabase/ssr'

/** The course front door: normal email + password, forgot-password and magic link. */
export default function SignInPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16 sm:px-6">
      <div className="w-full">
        <AuthForm
          mode="login"
          supabaseUrl={process.env.NEXT_PUBLIC_SUPABASE_URL!}
          supabaseAnonKey={process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}
          createBrowserClient={createBrowserClient}
          brandName="Own Your Stack"
          redirectTo="/own-your-stack/modules"
          signupPath="/own-your-stack/signup"
          forgotPasswordPath="/own-your-stack/forgot-password"
          callbackPath="/own-your-stack/auth/callback"
          loginPath="/own-your-stack/signin"
        />
      </div>
    </div>
  )
}
