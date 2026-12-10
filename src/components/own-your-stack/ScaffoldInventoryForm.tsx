'use client'

import { useState } from 'react'
import { SubmitButton } from '@/components/own-your-stack/SubmitButton'
import { saveScaffoldInventory } from '@/app/own-your-stack/(course)/modules/[slug]/actions'

/**
 * Six standard questions, each answered "the builder" or "me" with two checkboxes.
 * Checking one unchecks the other, so a row can only hold one answer; the hidden input carries
 * the value the server action validates.
 */
export function ScaffoldInventoryForm({
  slug,
  items,
  initial,
}: {
  slug: string
  items: { field: string; label: string }[]
  initial: Record<string, string>
}) {
  const [answers, setAnswers] = useState<Record<string, string>>(initial)

  function choose(field: string, value: 'builder' | 'user') {
    setAnswers((prev) => ({ ...prev, [field]: prev[field] === value ? '' : value }))
  }

  return (
    <form action={saveScaffoldInventory} className="space-y-4">
      <input type="hidden" name="slug" value={slug} />

      {items.map((item) => {
        const value = answers[item.field] ?? ''

        return (
          <fieldset key={item.field} className="rounded-xl border border-gray-border bg-black/30 p-4">
            <legend className="px-1 text-sm font-medium">{item.label}</legend>

            <div className="mt-2 flex flex-wrap gap-6">
              {(['builder', 'user'] as const).map((who) => (
                <label
                  key={who}
                  className="flex min-h-[44px] items-center gap-2 text-sm text-gray-light"
                >
                  <input
                    type="checkbox"
                    checked={value === who}
                    onChange={() => choose(item.field, who)}
                    className="h-5 w-5"
                  />
                  {who === 'builder' ? 'The builder' : 'Me'}
                </label>
              ))}
            </div>

            <input type="hidden" name={item.field} value={value} />
          </fieldset>
        )
      })}

      <p className="text-xs text-gray-light">
        Tick one for each row. All six are needed before Morgan can check them.
      </p>

      <SubmitButton pendingLabel="Saving…">Save your answers</SubmitButton>
    </form>
  )
}
