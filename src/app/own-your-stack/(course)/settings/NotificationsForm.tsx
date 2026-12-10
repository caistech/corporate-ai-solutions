'use client'

import { useState, useTransition } from 'react'
import { updateNotifications } from './actions'

/** Save with a visible confirmation — the value persisted before, but nothing said so. */
export function NotificationsForm({ initial }: { initial: boolean }) {
  const [pending, startTransition] = useTransition()
  const [saved, setSaved] = useState(false)

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setSaved(false)
        startTransition(async () => {
          await updateNotifications(data)
          setSaved(true)
        })
      }}
      className="mt-3 space-y-4"
    >
      <label className="flex min-h-[44px] items-center gap-3 text-sm text-gray-light">
        <input type="checkbox" name="notify_email" defaultChecked={initial} className="h-5 w-5" />
        Email me when a session is ready for a check.
      </label>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="min-h-[44px] rounded-lg bg-accent px-4 text-sm font-bold text-black transition-colors hover:bg-white disabled:opacity-60"
        >
          {pending ? 'Saving…' : 'Save'}
        </button>
        {saved && <span className="text-sm text-accent">Saved</span>}
      </div>
    </form>
  )
}
