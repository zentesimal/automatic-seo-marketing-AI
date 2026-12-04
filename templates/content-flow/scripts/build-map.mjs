// Builds the content map from content-flow/config.json (content_map), pages.csv and topics.csv.
// Deterministic: assigning clusters and stages and fetching Search Console happen before, in the content-map skill.
// Usage: node content-flow/scripts/build-map.mjs   (writes content-flow/map/<YYYY>-W<ww>.json and latest.json)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadConfig } from './load-config.mjs'

const flow = join(dirname(fileURLToPath(import.meta.url)), '..')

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

function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - day)
  const y = t.getUTCFullYear()
  const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7)
  return `${y}-W${String(w).padStart(2, '0')}`
}

const config = loadConfig(flow)
const cm = config.content_map
const clusters = cm.clusters.value
const stages = cm.stages.value
const strongPos = Number(cm.strong_position?.value ?? 10)
const minImpr = Number(cm.strong_min_impressions?.value ?? 10)
const topGaps = Number(cm.top_gaps?.value ?? 5)

const pages = parseCsv(readFileSync(join(flow, 'pages.csv'), 'utf8')).filter(
  (p) => p.status === 'live' && p.cluster
)
const topics = parseCsv(readFileSync(join(flow, 'topics.csv'), 'utf8'))
const measured = new Set((cm.measured_cells?.value ?? []).map((c) => `${c.cluster}|${c.stage}`))
const num = (v) => (v === '' || v === undefined ? 0 : Number(v) || 0)
const OPEN = new Set(['pending', 'in_progress', 'waiting_input', 'review', 'needs_update'])

// Internal links (crawl-links.mjs) and pillar status, both optional.
const livePaths = new Set(pages.map((p) => p.url))
const linksPath = join(flow, 'links.csv')
const links = existsSync(linksPath)
  ? parseCsv(readFileSync(linksPath, 'utf8')).filter((l) => l.from !== l.to)
  : []
const pillarsPath = join(flow, 'map', 'pillars.json')
const pillarStatus = existsSync(pillarsPath) ? JSON.parse(readFileSync(pillarsPath, 'utf8')) : {}
const pillarTarget = (url) => {
  if (livePaths.has(url)) return url
  const r = pillarStatus[url]?.redirect
  return r && livePaths.has(r) ? r : null
}
const clusterOut = clusters.map((c) => ({
  id: c.id,
  name: c.name,
  pillar_url: c.pillar_url,
  pillar_live: !!pillarTarget(c.pillar_url),
  pillar_page: pillarTarget(c.pillar_url)
}))
const pillarOf = (clusterId) => clusterOut.find((c) => c.id === clusterId)
const inbound = new Map()
const outbound = new Map()
for (const l of links) {
  inbound.set(l.to, (inbound.get(l.to) ?? 0) + 1)
  outbound.set(l.from, (outbound.get(l.from) ?? 0) + 1)
}
const linkSet = new Set(links.map((l) => `${l.from}>${l.to}`))
const linksTo = (from, c) => {
  const pc = pillarOf(c)
  return [pc.pillar_url, pc.pillar_page].filter(Boolean).some((u) => linkSet.has(`${from}>${u}`))
}

const cells = []
for (const c of clusters) {
  for (const s of stages) {
    const ps = pages
      .filter((p) => p.cluster === c.id && p.stage === s.id)
      .map((p) => ({
        url: p.url,
        title: p.title,
        kind: p.kind,
        clicks: num(p.clicks),
        impressions: num(p.impressions),
        position: p.position === '' ? null : num(p.position),
        indexed: p.indexed || null,
        index_state: p.index_state || null,
        bing: p.bing || null,
        inbound: inbound.get(p.url) ?? 0,
        outbound: outbound.get(p.url) ?? 0,
        to_pillar: linksTo(p.url, c.id),
        from_pillar:
          !!pillarOf(c.id).pillar_page && linkSet.has(`${pillarOf(c.id).pillar_page}>${p.url}`)
      }))
      .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
    const ts = topics
      .filter((t) => t.cluster === c.id && t.stage === s.id && OPEN.has(t.status))
      .map((t) => ({
        topic_id: t.topic_id,
        topic: t.topic,
        status: t.status,
        destination: t.destination,
        demand: num(t.impressions) || num(t.search_volume)
      }))
      .sort((a, b) => b.demand - a.demand)
    const performs = ps.some(
      (p) =>
        p.clicks > 0 || (p.position !== null && p.position <= strongPos && p.impressions >= minImpr)
    )
    const queued = ts.some((t) => t.status !== 'needs_update')
    let state
    if (ps.length) state = performs ? 'strong' : 'weak'
    else if (queued) state = 'queued'
    else state = measured.has(`${c.id}|${s.id}`) ? 'no_demand' : 'unexplored'
    const demand = ps.reduce((a, p) => a + p.impressions, 0) + ts.reduce((a, t) => a + t.demand, 0)
    cells.push({ cluster: c.id, stage: s.id, state, demand, pages: ps, topics: ts })
  }
}

const counted = cells.filter((c) => c.state !== 'no_demand')
const withPages = counted.filter((c) => c.pages.length).length
const demandOpen = cells.reduce(
  (a, c) =>
    a + c.topics.filter((x) => x.status !== 'needs_update').reduce((s, x) => s + x.demand, 0),
  0
)

const mapDir = join(flow, 'map')
mkdirSync(mapDir, { recursive: true })
const prevPath = join(mapDir, 'latest.json')
const prev = existsSync(prevPath) ? JSON.parse(readFileSync(prevPath, 'utf8')) : null
const week = isoWeek(new Date())
const changes =
  prev && prev.week !== week
    ? cells
        .map((c) => ({
          c,
          p: prev.cells.find((x) => x.cluster === c.cluster && x.stage === c.stage)
        }))
        .filter(({ c, p }) => p && p.state !== c.state)
        .map(({ c, p }) => ({ cluster: c.cluster, stage: c.stage, from: p.state, to: c.state }))
    : (prev?.changes ?? [])

const name = (id, list) => list.find((x) => x.id === id)?.name ?? id
const pillarMissing = (id) => !clusterOut.find((c) => c.id === id)?.pillar_live
function proposal(c) {
  if (c.state === 'queued') {
    const t = c.topics.find((x) => x.status !== 'needs_update')
    return `Next in the queue: "${t.topic}"${t.demand ? ` (demand ${t.demand})` : ''}.`
  }
  if (c.state === 'weak') {
    const t = c.topics.find((x) => x.status === 'needs_update')
    if (t) return `Already in the update queue: "${t.topic}".`
    const p = [...c.pages].sort((a, b) => b.impressions - a.impressions)[0]
    return `Strengthen ${p.url}: ${p.impressions} impressions in 90 days${p.position ? `, position ${p.position}` : ''}, no clicks.`
  }
  if (c.state === 'unexplored')
    return 'No pages or topics. Measure demand with 2 or 3 searches for this stage (paid: asks first).'
  return ''
}
// Opportunity first: impressions a weak cell already gets, demand waiting in the queue, then unexplored marketing stages
// in clusters without a pillar. "use" cells belong to the help center queue, so they rank last.
const impressionsOf = (c) => c.pages.reduce((a, p) => a + p.impressions, 0)
const score = (c) => {
  if (c.state === 'weak')
    return impressionsOf(c) >= minImpr ? 100 + Math.min(impressionsOf(c), 5000) / 5 : -1
  if (c.state === 'queued') return 80 + Math.min(c.demand, 5000) / 10
  if (c.state === 'unexplored')
    return c.stage === 'use' ? 0 : 120 + (pillarMissing(c.cluster) ? 60 : 0)
  return -1e9
}
const gaps = cells
  .filter((c) => ['unexplored', 'queued', 'weak'].includes(c.state))
  .sort((a, b) => score(b) - score(a))
  .filter((c) => score(c) > 0)
  .slice(0, topGaps)
  .map((c) => ({
    cluster: c.cluster,
    stage: c.stage,
    state: c.state,
    why: `${name(c.cluster, clusters)} · ${name(c.stage, stages)}: ${{ unexplored: 'no content or topics', queued: 'nothing published yet', weak: 'pages exist but underperform' }[c.state]}${pillarMissing(c.cluster) ? '; the cluster has no pillar page yet' : ''}.`,
    proposal: proposal(c)
  }))

const map = {
  week,
  generated_at: new Date().toISOString(),
  clusters: clusterOut,
  stages: stages.map((s) => ({ id: s.id, name: s.name, description: s.description })),
  cells,
  coverage: {
    cells: counted.length,
    cells_with_pages: withPages,
    cells_strong: cells.filter((c) => c.state === 'strong').length,
    percent: counted.length ? Math.round((withPages / counted.length) * 100) : 0,
    demand_open: demandOpen
  },
  changes,
  top_gaps: gaps,
  indexing: {
    checked: pages.filter((p) => p.indexed).length,
    not_indexed: pages
      .filter((p) => p.indexed === 'no')
      .map((p) => ({
        url: p.url,
        title: p.title,
        cluster: p.cluster,
        kind: p.kind,
        state: p.index_state,
        inbound: inbound.get(p.url) ?? 0
      }))
  },
  links: links
    .filter((l) => livePaths.has(l.from) && livePaths.has(l.to))
    .map((l) => [l.from, l.to]),
  orphans: pages
    .filter((p) => !(inbound.get(p.url) ?? 0) && !clusterOut.some((c) => c.pillar_page === p.url))
    .map((p) => ({ url: p.url, title: p.title, cluster: p.cluster, kind: p.kind })),
  pillar_links: clusterOut
    .filter((c) => c.pillar_live)
    .map((c) => {
      const members = pages.filter(
        (p) => p.cluster === c.id && p.url !== c.pillar_page && p.kind !== 'help'
      )
      return {
        cluster: c.id,
        pages: members.length,
        to_pillar: members.filter((p) => linksTo(p.url, c.id)).length,
        from_pillar: members.filter((p) => linkSet.has(`${c.pillar_page}>${p.url}`)).length
      }
    }),
  missing_pillars: clusterOut
    .filter((c) => !c.pillar_live)
    .map((c) => ({
      cluster: c.id,
      pillar_url: c.pillar_url,
      proposal: `Create the ${c.name} pillar page at ${c.pillar_url} (a new landing) and link the cluster's ${pages.filter((p) => p.cluster === c.id).length} pages from it.`
    }))
}
writeFileSync(join(mapDir, `${week}.json`), JSON.stringify(map, null, 2) + '\n')
writeFileSync(prevPath, JSON.stringify(map, null, 2) + '\n')
const counts = cells.reduce((a, c) => ((a[c.state] = (a[c.state] || 0) + 1), a), {})
console.log(
  `${week}: coverage ${map.coverage.percent}% (${map.coverage.cells_with_pages}/${map.coverage.cells} cells, ${map.coverage.cells_strong} strong) · ${JSON.stringify(counts)} · pillars missing: ${clusterOut
    .filter((c) => !c.pillar_live)
    .map((c) => c.pillar_url)
    .join(', ')}`
)
