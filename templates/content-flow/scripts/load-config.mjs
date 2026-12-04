// Reads content-flow/config.json on top of the defaults in config.example.json.
// config.json holds only the settings the person changed; every other setting
// (and every description) comes from the example. A setting's `value` is always
// replaced as a whole, never merged, so a list or an object in config.json wins.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

function merge(base, over) {
  if (over === undefined) return base
  if (base === null || typeof base !== 'object' || Array.isArray(base)) return over
  if (over === null || typeof over !== 'object' || Array.isArray(over)) return over
  const out = { ...base }
  for (const [k, v] of Object.entries(over)) out[k] = k === 'value' ? v : merge(base[k], v)
  return out
}

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

// flow: the content-flow folder of the person's project.
export function loadConfig(flow) {
  const candidates = [join(flow, 'config.example.json')]
  if (process.env.CLAUDE_PLUGIN_ROOT)
    candidates.push(
      join(process.env.CLAUDE_PLUGIN_ROOT, 'templates', 'content-flow', 'config.example.json')
    )
  const exampleFile = candidates.find((f) => existsSync(f))
  const example = exampleFile ? readJson(exampleFile) : {}
  const own = join(flow, 'config.json')
  if (!existsSync(own)) {
    if (!exampleFile) throw new Error(`No ${own} and no config.example.json: run the setup first.`)
    console.error(
      `No content-flow/config.json yet: using the example settings (run the setup to make your own).`
    )
    return example
  }
  return merge(example, readJson(own))
}

// The value of a setting by its dotted path ("blog.posts_folder"), or undefined.
export function setting(config, path) {
  return path.split('.').reduce((o, k) => (o ? o[k] : undefined), config)?.value
}
