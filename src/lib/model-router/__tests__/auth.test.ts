import { describe, expect, it } from 'vitest'
import { authorisedModelRouterRead } from '../auth'

const headers = (value?: string) => new Headers(value ? { authorization: value } : {})

describe('authorisedModelRouterRead', () => {
  it('fails closed when USAGE_INGEST_TOKEN is unset', () => {
    expect(authorisedModelRouterRead(headers('Bearer anything'), {})).toBe(false)
  })

  it('accepts only the exact bearer token', () => {
    const env = { USAGE_INGEST_TOKEN: 'secret-token' }
    expect(authorisedModelRouterRead(headers('Bearer secret-token'), env)).toBe(true)
    expect(authorisedModelRouterRead(headers('Bearer wrong'), env)).toBe(false)
    expect(authorisedModelRouterRead(headers('secret-token'), env)).toBe(false)
    expect(authorisedModelRouterRead(headers(), env)).toBe(false)
  })
})
