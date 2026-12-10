// @explanatory-header-exempt — auth surface (login / signup / password flows are self-explanatory by web convention)
'use client'

import { AuthForm } from '@caistech/corporate-components'
import { createBrowserClient } from '@supabase/ssr'

export default function DistributorLoginPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16 sm:px-6">
      <div className="w-full">
        <AuthForm
          mode="login"
          supabaseUrl={process.env.NEXT_PUBLIC_SUPABASE_URL!}
          supabaseAnonKey={process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}
          createBrowserClient={createBrowserClient}
          brandName="Distributor portal"
          redirectTo="/distributor"
          signupPath="/distributor/signup"
          forgotPasswordPath="/distributor/forgot-password"
          callbackPath="/distributor/auth/callback"
          loginPath="/distributor/login"
        />
      </div>
    </div>
  )
}
