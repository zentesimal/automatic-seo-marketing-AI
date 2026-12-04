// Prepares the cloud copy that the panel (Blog Desk by default) shows on the phone and the web.
// Writes one JSON file per document into content-flow/.mirror/ ({ text, updated_at }), ready to send with
// ArtifactData using file_path, so the contents never pass through the conversation.
// Usage: node content-flow/scripts/mirror-docs.mjs [--source daily-run]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadConfig } from './load-config.mjs'

const flow = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(flow, '.mirror')
mkdirSync(out, { recursive: true })
const source = process.argv.includes('--source')
  ? process.argv[process.argv.indexOf('--source') + 1]
  : 'daily-run'
const now = new Date().toISOString()

const files = {
  config: 'config.json',
  topics: 'topics.csv',
  first_party: 'first-party.csv',
  facts: 'facts.csv',
  requests: 'requests.csv',
  map: 'map/latest.json'
}
const written = []
for (const [key, rel] of Object.entries(files)) {
  const path = join(flow, rel)
  if (!existsSync(path)) continue
  // The config goes out with the defaults filled in, so the phone shows every setting.
  let text =
    key === 'config' ? JSON.stringify(loadConfig(flow), null, 2) : readFileSync(path, 'utf8')
  // A database document holds at most 256 KiB: drop the link list from a large map (the radial view then hides links).
  if (key === 'map' && text.length > 240000) {
    const map = JSON.parse(text)
    delete map.links
    map.links_trimmed = true
    text = JSON.stringify(map)
  }
  writeFileSync(join(out, `${key}.json`), JSON.stringify({ text, updated_at: now }))
  written.push(key)
}

// The setup checklist's file checks, the same shape the panel computes on the Mac: yes or no only,
// never a file's contents or the image key itself.
const repo = join(flow, '..')
const config = loadConfig(flow)
const cfg = (path) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), config)?.value
const has = (rel) => !!rel && existsSync(join(repo, rel))
let status = {}
try {
  status = JSON.parse(readFileSync(join(flow, 'setup-status.json'), 'utf8'))
} catch {
  // Missing or unreadable: keep the default.
}
let envKey = false
try {
  envKey = /^\s*OPENAI_API_KEY\s*=\s*\S+/m.test(readFileSync(join(repo, '.env'), 'utf8'))
} catch {
  // Missing or unreadable: keep the default.
}
let styleImages = 0
try {
  styleImages = readdirSync(join(repo, cfg('blog.image_style_folder'))).filter((f) =>
    /\.(png|jpe?g|webp)$/i.test(f)
  ).length
} catch {
  // Missing or unreadable: keep the default.
}
// Can a run publish to the CMS on its own? A permission rule with publish_documents in Claude Code's settings.
// The same files say whether runs may write the post files (outside the repository) and use Google Drive.
let publishAllowed = false
const allowAll = []
const dirsAll = []
for (const path of [
  join(repo, '.claude/settings.local.json'),
  join(repo, '.claude/settings.json'),
  join(homedir(), '.claude/settings.json')
]) {
  try {
    const perms = JSON.parse(readFileSync(path, 'utf8'))?.permissions ?? {}
    const allow = Array.isArray(perms.allow) ? perms.allow : []
    allowAll.push(...allow)
    if (Array.isArray(perms.additionalDirectories)) dirsAll.push(...perms.additionalDirectories)
    if (allow.some((r) => /publish_documents/.test(r))) publishAllowed = true
  } catch {
    // Missing or unreadable: keep the default.
  }
}
const expandHome = (d) =>
  String(d)
    .replace(/^~(?=\/|$)/, homedir())
    .replace(/\/+$/, '')
const postsRoot = dirname(expandHome(cfg('blog.posts_folder') || '~/blog-desk/posts'))
const folderAllowed = dirsAll
  .map(expandHome)
  .some((d) => postsRoot === d || postsRoot.startsWith(d + '/'))
const driveRules = status.drive_permission?.rules ?? []
const driveAllowed =
  driveRules.length > 0 &&
  driveRules.every(
    (r) => allowAll.includes(r) || allowAll.includes(r.split('__').slice(0, 2).join('__'))
  )
// Creating and re-arming the one-time task that puts a waiting post live at its publish time.
const scheduleAllowed = [
  'mcp__scheduled-tasks__create_scheduled_task',
  'mcp__scheduled-tasks__update_scheduled_task'
].every((r) => allowAll.includes(r) || allowAll.includes(r.split('__').slice(0, 2).join('__')))
const setup = {
  status,
  files: {
    publish_allowed: publishAllowed,
    folder_allowed: folderAllowed,
    drive_allowed: driveAllowed,
    schedule_allowed: scheduleAllowed,
    env_key: envKey,
    guidelines: has(cfg('blog.guidelines_file')),
    context: has(cfg('blog.context_file')),
    style_images: styleImages,
    // Landing pages are optional: without a landing_site section there is no site map to check.
    site_map: config.landing_site ? has(cfg('landing_site.site_map')) : false
  }
}
writeFileSync(
  join(out, 'setup.json'),
  JSON.stringify({ text: JSON.stringify(setup), updated_at: now })
)
written.push('setup')

// The last 10 run records, newest first.
const runsDir = join(flow, 'runs')
const runs = existsSync(runsDir)
  ? readdirSync(runsDir)
      .filter((f) => f.endsWith('.json'))
      // <date>.json, then <date>-2.json, <date>-3.json for later runs that day: newest first.
      .sort((a, b) => {
        const key = (n) => {
          const m = /^(\d{4}-\d{2}-\d{2})(?:-(\d+))?\.json$/.exec(n)
          return m ? [m[1], Number(m[2] || 1)] : [n, 0]
        }
        const [x, y] = [key(a), key(b)]
        return x[0] < y[0] ? 1 : x[0] > y[0] ? -1 : y[1] - x[1]
      })
      .slice(0, 10)
      .map((f) => {
        try {
          return { file: f, ...JSON.parse(readFileSync(join(runsDir, f), 'utf8')) }
        } catch {
          return { file: f, broken: true }
        }
      })
  : []
writeFileSync(
  join(out, 'runs.json'),
  JSON.stringify({ text: JSON.stringify(runs), updated_at: now })
)
written.push('runs')

const lock = existsSync(join(flow, '.daily-run.lock'))
  ? readFileSync(join(flow, '.daily-run.lock'), 'utf8').trim() || 'running'
  : null
writeFileSync(join(out, 'meta.json'), JSON.stringify({ updated_at: now, source, lock, hashes: {} }))
written.push('meta')
console.log(`Wrote ${written.length} documents to ${out}: ${written.join(', ')}`)
