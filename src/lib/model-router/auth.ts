/**
 * Shared bearer-token gate for the model-router read endpoints (/api/model-router/*).
 *
 * Products hold no cockpit service-role key, so they read the merged policy + evidence through
 * these endpoints using the same shared token they already use for usage ingest
 * (USAGE_INGEST_TOKEN). Fails CLOSED: an unset token rejects every request.
 */
export function authorisedModelRouterRead(
  headers: Pick<Headers, 'get'>,
  env: Record<string, string | undefined> = process.env,
): boolean {
  const expected = env.USAGE_INGEST_TOKEN
  if (!expected) {
    console.error('[model-router] USAGE_INGEST_TOKEN not set — rejecting (fail closed)')
    return false
  }
  const header = headers.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  return token.length > 0 && token === expected
}
