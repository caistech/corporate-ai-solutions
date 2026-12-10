'use client'

import { useState, useTransition } from 'react'
import { inviteDistributor, type InviteDistributorResult } from './actions'

export function InviteDistributorForm() {
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<InviteDistributorResult | null>(null)

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setResult(null)
    startTransition(async () => {
      const outcome = await inviteDistributor(data)
      setResult(outcome)
      if (outcome.ok) event.currentTarget.reset()
    })
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm text-gray-light">Distributor name</span>
          <input
            name="name"
            required
            placeholder="PreLabz"
            className="mt-1 min-h-[44px] w-full rounded-lg border border-gray-border bg-black px-3 text-base text-white outline-none focus:border-accent"
          />
        </label>
        <label className="block">
          <span className="text-sm text-gray-light">Contact email</span>
          <input
            type="email"
            name="email"
            required
            placeholder="owner@prelabz.example"
            className="mt-1 min-h-[44px] w-full rounded-lg border border-gray-border bg-black px-3 text-base text-white outline-none focus:border-accent"
          />
        </label>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={pending}
            className="min-h-[44px] rounded-lg bg-accent px-4 text-sm font-bold text-black transition-colors hover:bg-white disabled:opacity-50"
          >
            {pending ? 'Creating…' : 'Create distributor and Stripe account'}
          </button>
        </div>
      </form>

      {result && (
        <div
          className={`rounded-lg border p-4 text-sm ${
            result.ok ? 'border-accent/40 bg-accent/5' : 'border-orange/40 bg-orange/10'
          }`}
        >
          <p className={result.ok ? 'text-accent' : 'text-orange'}>{result.message}</p>
          {result.onboardingUrl && (
            <input
              readOnly
              value={result.onboardingUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="mt-3 min-h-[44px] w-full rounded-lg border border-gray-border bg-black px-3 text-sm text-white"
            />
          )}
        </div>
      )}
    </div>
  )
}
