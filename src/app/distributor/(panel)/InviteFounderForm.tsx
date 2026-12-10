'use client'

import { useState, useTransition } from 'react'
import { inviteFounder, type InviteResult } from './actions'

export function InviteFounderForm() {
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<InviteResult | null>(null)

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setResult(null)
    startTransition(async () => {
      setResult(await inviteFounder(data))
    })
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="text-sm text-gray-light">Founder email</span>
          <input
            type="email"
            name="email"
            required
            className="mt-1 min-h-[44px] w-full rounded-lg border border-gray-border bg-black px-3 text-base text-white outline-none focus:border-accent"
          />
        </label>

        <label className="block">
          <span className="text-sm text-gray-light">Product</span>
          <select
            name="plan"
            defaultValue="own"
            className="mt-1 min-h-[44px] w-full rounded-lg border border-gray-border bg-black px-3 text-base text-white outline-none focus:border-accent"
          >
            <option value="own">Own Your Stack — $79 + tax</option>
            <option value="control">Control Your Stack — $99 + tax</option>
          </select>
        </label>

        <button
          type="submit"
          disabled={pending}
          className="min-h-[44px] rounded-lg bg-accent px-4 text-sm font-bold text-black transition-colors hover:bg-white disabled:opacity-50"
        >
          {pending ? 'Creating the seat…' : 'Create the seat and pay link'}
        </button>
      </form>

      {result && (
        <div
          className={`rounded-lg border p-4 text-sm ${
            result.ok ? 'border-accent/40 bg-accent/5' : 'border-orange/40 bg-orange/10'
          }`}
        >
          <p className={result.ok ? 'text-accent' : 'text-orange'}>{result.message}</p>
          {result.checkoutUrl && (
            <input
              readOnly
              value={result.checkoutUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="mt-3 min-h-[44px] w-full rounded-lg border border-gray-border bg-black px-3 text-sm text-white"
            />
          )}
        </div>
      )}
    </div>
  )
}
