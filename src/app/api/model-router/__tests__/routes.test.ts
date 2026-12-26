import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  policy: { policyVersion: '2026-12-21.4', operations: {} } as Record<string, unknown>,
  policyError: null as Error | null,
  snapshot: { version: 'eval-1', scorecards: [] } as Record<string, unknown> | null,
  policyCalls: 0,
  evidenceCalls: [] as string[],
}))

vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({}) }))
vi.mock('@caistech/model-router/store', () => ({
  createSupabaseModelStore: () => ({
    loadPolicy: async () => {
      h.policyCalls += 1
      if (h.policyError) throw h.policyError
      return h.policy
    },
    evidenceSource: () => ({
      load: async (operation: string) => {
        h.evidenceCalls.push(operation)
        return h.snapshot
      },
    }),
  }),
}))

import { GET as getPolicy } from '../policy/route'
import { GET as getEvidence } from '../evidence/route'

const TOKEN = 'ingest-secret'
const previousToken = process.env.USAGE_INGEST_TOKEN

beforeEach(() => {
  process.env.USAGE_INGEST_TOKEN = TOKEN
  h.policy = { policyVersion: '2026-12-21.4', operations: {} }
  h.policyError = null
  h.snapshot = { version: 'eval-1', scorecards: [] }
  h.policyCalls = 0
  h.evidenceCalls = []
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://db.example.test'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
})

afterEach(() => {
  if (previousToken === undefined) delete process.env.USAGE_INGEST_TOKEN
  else process.env.USAGE_INGEST_TOKEN = previousToken
})

const call = (handler: (req: never) => Promise<Response>, url: string, auth?: string) =>
  handler(new Request(url, { headers: auth ? { authorization: auth } : {} }) as never)

describe('GET /api/model-router/policy', () => {
  it('rejects missing or wrong tokens', async () => {
    expect((await call(getPolicy, 'https://cockpit.test/api/model-router/policy')).status).toBe(401)
    expect((await call(getPolicy, 'https://cockpit.test/api/model-router/policy', 'Bearer wrong')).status).toBe(401)
    expect(h.policyCalls).toBe(0)
  })

  it('returns the validated policy with no-store', async () => {
    const res = await call(getPolicy, 'https://cockpit.test/api/model-router/policy', `Bearer ${TOKEN}`)
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ policy: h.policy })
    expect(h.policyCalls).toBe(1)
  })

  it('returns 500 when the policy cannot be loaded', async () => {
    h.policyError = new Error('model_operations unreadable')
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await call(getPolicy, 'https://cockpit.test/api/model-router/policy', `Bearer ${TOKEN}`)
    expect(res.status).toBe(500)
    errSpy.mockRestore()
  })
})

describe('GET /api/model-router/evidence', () => {
  it('rejects missing token and missing operation', async () => {
    expect((await call(getEvidence, 'https://cockpit.test/api/model-router/evidence?operation=x')).status).toBe(401)
    expect((await call(getEvidence, 'https://cockpit.test/api/model-router/evidence', `Bearer ${TOKEN}`)).status).toBe(400)
    expect(h.evidenceCalls).toEqual([])
  })

  it('returns the snapshot for an operation, null when none exists', async () => {
    const res = await call(
      getEvidence,
      'https://cockpit.test/api/model-router/evidence?operation=kira.ops.inbox_triage',
      `Bearer ${TOKEN}`,
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ operation: 'kira.ops.inbox_triage', snapshot: h.snapshot })
    expect(h.evidenceCalls).toEqual(['kira.ops.inbox_triage'])

    h.snapshot = null
    const none = await call(
      getEvidence,
      'https://cockpit.test/api/model-router/evidence?operation=kira.other',
      `Bearer ${TOKEN}`,
    )
    expect(await none.json()).toEqual({ operation: 'kira.other', snapshot: null })
  })
})
