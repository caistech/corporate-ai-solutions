'use client'

import { createBrowserClient } from '@supabase/ssr'

/** The course's browser Supabase client. One factory, so pages do not hand-roll it. */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
