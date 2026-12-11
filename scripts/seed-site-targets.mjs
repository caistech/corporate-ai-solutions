#!/usr/bin/env node
//
// Seed site_probe_targets from the portfolio manifest + the live Vercel projects.
//
// The cockpit's own `portfolio_manifest` table carries slugs and Vercel project ids, not public
// URLs; the canonical URLs live in cais-shared-services/portfolio-manifest.yaml. This reads that
// file once and upserts a public root URL per product. Entries with no URL are skipped; entries
// whose URL points at an admin path are reduced to the site root.
//
// Usage:
//   node --env-file=.env.local scripts/seed-site-targets.mjs [path-to-portfolio-manifest.yaml]

import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import YAML from 'yaml';

const manifestPath =
  process.argv[2] ?? 'C:/Users/denni/PycharmProjects/cais-shared-services/portfolio-manifest.yaml';

// The four live Vercel projects in the cockpit's team. Their YAML entries are absent or use a
// custom domain, so they are added explicitly; the default project domain is the reliable probe
// target when no custom domain is registered.
const EXTRA = [
  { slug: 'lingo-pure-ai', url: 'https://lingo-pure-ai.vercel.app' },
  { slug: 'sayfix', url: 'https://sayfix.vercel.app' },
  { slug: 'corporate-ai-solutions', url: 'https://www.corporateaisolutions.com' },
  { slug: 'kira', url: 'https://kiraexec.com' },
];

const raw = readFileSync(manifestPath, 'utf8');
const parsed = YAML.parse(raw);
const registry = parsed?.product_registry ?? {};

const targets = new Map();
for (const [slug, entry] of Object.entries(registry)) {
  const canonical = entry?.canonical_url;
  if (typeof canonical !== 'string' || !canonical.startsWith('http')) continue;
  try {
    const url = new URL(canonical);
    // A probe of an admin path hits a login wall; the site root is the health signal.
    url.pathname = '/';
    url.search = '';
    url.hash = '';
    targets.set(slug, url.toString().replace(/\/$/, ''));
  } catch {
    continue;
  }
}
for (const item of EXTRA) targets.set(item.slug, item.url);

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

let upserted = 0;
for (const [slug, url] of targets) {
  const { error } = await supabase
    .from('site_probe_targets')
    .upsert({ slug, url, enabled: true, updated_at: new Date().toISOString() }, { onConflict: 'slug' });
  if (error) {
    console.error(`[seed-site-targets] ${slug}: ${error.message}`);
    continue;
  }
  upserted += 1;
}

console.log(`[seed-site-targets] parsed ${Object.keys(registry).length} products; upserted ${upserted} targets`);
console.log(JSON.stringify([...targets.entries()], null, 0));
