'use client'

import { useState } from 'react'

/** A copyable command. A founder should never retype a path or a flag from a screenshot. */
export function CommandBlock({ command }: { command: string }) {
  const [copied, setCopied] = useState(false)

  return (
    <div className="mt-2 flex items-start gap-2">
      <pre className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-gray-border bg-black px-3 py-2 text-sm text-accent">
        <code className="whitespace-pre-wrap break-all">{command}</code>
      </pre>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(command)
            setCopied(true)
            window.setTimeout(() => setCopied(false), 1500)
          } catch {
            setCopied(false)
          }
        }}
        className="min-h-[44px] shrink-0 rounded-lg border border-gray-border px-3 text-sm text-gray-light transition-colors hover:border-accent hover:text-accent"
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}
