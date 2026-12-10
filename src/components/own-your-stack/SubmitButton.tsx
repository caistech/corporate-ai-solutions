'use client'

import { useFormStatus } from 'react-dom'

/** Shows that the server action is in flight, so the save does not look like a no-op. */
export function SubmitButton({
  children,
  pendingLabel,
}: {
  children: React.ReactNode
  pendingLabel: string
}) {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-[44px] rounded-lg bg-accent px-4 text-sm font-bold text-black transition-colors hover:bg-white disabled:opacity-60"
    >
      {pending ? pendingLabel : children}
    </button>
  )
}
