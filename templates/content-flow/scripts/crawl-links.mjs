// Reads the internal links between the site's live pages, for the radial view of the content map.
// Free: fetches each live page of content-flow/pages.csv and keeps the links inside <main> (menus inside it removed),
// dropping targets that most pages link to (navigation, footer, the demo button). Writes content-flow/links.csv.
// Usage: node content-flow/scripts/crawl-links.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadConfig } from './load-config.mjs'

const flow = join(dirname(fileURLToPath(import.meta.url)), '..')
const config = loadConfig(flow)
const domain = config.site.domain.value.replace(/^www\./, '')
const locales = (config.site?.locales?.value ?? config.landing_site?.locales?.value ?? []).filter(
  (l) => l !== config.site.language.value
)

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (c === '"') q = false
      else field += c
      continue
    }
    if (c === '"') q = true
    else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (c !== '\r') field += c
  }
  if (field.length || row.length) {
    row.push(field)
    rows.push(row)
  }
  const [header, ...body] = rows.filter((r) => r.some((x) => x.trim()))
  return body.map((r) => Object.fromEntries(header.map((k, i) => [k.trim(), r[i] ?? ''])))
}

const pages = parseCsv(readFileSync(join(flow, 'pages.csv'), 'utf8')).filter(
  (p) => p.status === 'live'
)
const known = new Set(pages.map((p) => p.url))
for (const c of config.content_map.clusters.value) known.add(c.pillar_url)

function normalize(href) {
  let h = href.trim().replace(/&amp;/g, '&')
  const abs = new RegExp(`^https?://(www\\.)?${domain.replace('.', '\\.')}`)
  if (abs.test(h)) h = h.replace(abs, '') || '/'
  if (!h.startsWith('/') || h.startsWith('//')) return null
  h = h.split(/[?#]/)[0].replace(/\/+$/, '') || '/'
  if (locales.some((l) => h === `/${l}` || h.startsWith(`/${l}/`))) return null
  return known.has(h) ? h : null
}

async function linksOf(url) {
  try {
    const res = await fetch(`https://${domain}${url}`, {
      redirect: 'follow',
      signal: AbortSignal.timeout(20000)
    })
    if (!res.ok) return []
    const html = await res.text()
    const main = (/<main[\s\S]*?<\/main>/i.exec(html)?.[0] ?? html).replace(
      /<nav[\s\S]*?<\/nav>/gi,
      ''
    )
    const out = new Set()
    for (const m of main.matchAll(/href="([^"]+)"/g)) {
      const to = normalize(m[1])
      if (to && to !== url) out.add(to)
    }
    return [...out]
  } catch {
    return null
  }
}

const results = new Map()
const queue = [...pages]
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const p = queue.shift()
      results.set(p.url, await linksOf(p.url))
    }
  })
)

// Targets linked from most pages are navigation, not content.
const fetched = [...results.values()].filter(Boolean)
const freq = new Map()
for (const links of fetched) for (const to of links) freq.set(to, (freq.get(to) ?? 0) + 1)
const template = new Set([...freq].filter(([, n]) => n >= fetched.length * 0.5).map(([to]) => to))

const lines = ['from,to']
let failed = 0
for (const [from, links] of results) {
  if (!links) {
    failed++
    continue
  }
  for (const to of links) if (!template.has(to)) lines.push(`${from},${to}`)
}
writeFileSync(join(flow, 'links.csv'), lines.join('\r\n') + '\r\n')

// Pillar pages: live, redirected to another page, or missing.
const pillars = {}
for (const c of config.content_map.clusters.value) {
  try {
    const res = await fetch(`https://${domain}${c.pillar_url}`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(15000)
    })
    const loc = res.headers.get('location')
    pillars[c.pillar_url] = { status: res.status, redirect: loc ? (normalize(loc) ?? loc) : null }
  } catch {
    pillars[c.pillar_url] = { status: 0, redirect: null }
  }
}
writeFileSync(join(flow, 'map', 'pillars.json'), JSON.stringify(pillars, null, 2) + '\n')
console.log(
  `${lines.length - 1} content links from ${fetched.length} pages · ${failed} failed · navigation targets dropped: ${[...template].join(', ') || 'none'}`
)
