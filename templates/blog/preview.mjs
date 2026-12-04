import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadConfig } from '../content-flow/scripts/load-config.mjs'

const root = dirname(fileURLToPath(import.meta.url))
const repo = join(root, '..')
// Post files live in blog.posts_folder (outside the repository); the preview goes in a "preview" folder next to it.
const config = loadConfig(join(repo, 'content-flow'))
const postsSetting = config.blog?.posts_folder?.value || '~/blog-desk/posts'
const postsDir = postsSetting.startsWith('~')
  ? join(homedir(), postsSetting.slice(1))
  : isAbsolute(postsSetting)
    ? postsSetting
    : join(repo, postsSetting)
const postsName = basename(postsDir)
const previewDir = join(dirname(postsDir), 'preview')
// With the Markdown store, a post that was already uploaded lives in blog.markdown_folder as <slug>.md
// (front matter + body); the preview reads it from there when the post folder has no article.md.
const markdownStore = config.cms?.store?.value === 'markdown'
const markdownDir = join(repo, config.blog?.markdown_folder?.value || 'content/blog')
function articleFor(slug) {
  const local = join(postsDir, slug, 'article.md')
  if (existsSync(local)) return { path: local, uploaded: false }
  const uploaded = join(markdownDir, `${slug}.md`)
  if (markdownStore && existsSync(uploaded)) return { path: uploaded, uploaded: true }
  return null
}
function splitFrontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  return m ? { front: m[1], body: text.slice(m[0].length) } : { front: '', body: text }
}

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    const next = text[i + 1]
    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"'
        i++
      } else if (char === '"') {
        inQuotes = false
      } else {
        field += char
      }
      continue
    }
    if (char === '"') inQuotes = true
    else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (char !== '\r') field += char
  }
  if (field.length || row.length) {
    row.push(field)
    rows.push(row)
  }
  const [header, ...body] = rows.filter((cells) => cells.some((cell) => cell.trim()))
  return body.map((cells) =>
    Object.fromEntries(header.map((key, index) => [key.trim(), cells[index] ?? '']))
  )
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function inline(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
}

function markdownToHtml(markdown) {
  const lines = markdown.replaceAll('\r\n', '\n').split('\n')
  const out = []
  let list = null
  const closeList = () => {
    if (list) {
      out.push(list === 'ul' ? '</ul>' : '</ol>')
      list = null
    }
  }
  let table = null
  const closeTable = () => {
    if (!table) return
    const [head, , ...rest] = table
    const cells = (row) =>
      row
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((cell) => inline(cell.trim()))
    out.push(
      `<table><thead><tr>${cells(head)
        .map((c) => `<th>${c}</th>`)
        .join('')}</tr></thead><tbody>${rest
        .map(
          (row) =>
            `<tr>${cells(row)
              .map((c) => `<td>${c}</td>`)
              .join('')}</tr>`
        )
        .join('')}</tbody></table>`
    )
    table = null
  }
  for (const line of lines) {
    // Tables and quotes appear in Sanity as Table and Quote blocks; render them so the text approval shows them.
    if (/^\|.*\|\s*$/.test(line)) {
      closeList()
      table = table ?? []
      table.push(line.trim())
      continue
    }
    closeTable()
    const quote = /^>\s?(.*)$/.exec(line)
    if (quote) {
      closeList()
      out.push(`<blockquote>${inline(quote[1])}</blockquote>`)
      continue
    }
    const heading = /^(#{1,3})\s+(.+)$/.exec(line)
    const bullet = /^[-*]\s+(.+)$/.exec(line)
    const numbered = /^\d+\.\s+(.+)$/.exec(line)
    const image = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(line)
    if (heading) {
      closeList()
      const level = heading[1].length
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`)
    } else if (image) {
      closeList()
      out.push(
        `<figure><img src="${escapeHtml(image[2])}" alt="${escapeHtml(image[1])}"><figcaption>${escapeHtml(image[1])}</figcaption></figure>`
      )
    } else if (bullet) {
      if (list !== 'ul') {
        closeList()
        out.push('<ul>')
        list = 'ul'
      }
      out.push(`<li>${inline(bullet[1])}</li>`)
    } else if (numbered) {
      if (list !== 'ol') {
        closeList()
        out.push('<ol>')
        list = 'ol'
      }
      out.push(`<li>${inline(numbered[1])}</li>`)
    } else if (!line.trim()) {
      closeList()
    } else {
      closeList()
      out.push(`<p>${inline(line)}</p>`)
    }
  }
  closeList()
  closeTable()
  return out.join('\n')
}

function page(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>
    body { font: 17px/1.5 Georgia, serif; max-width: 46rem; margin: 2rem auto; padding: 0 1rem; color: #1c1917; }
    a { color: #9a3412; }
    code { font-family: ui-monospace, monospace; font-size: 0.9em; }
    img { max-width: 100%; height: auto; }
    figure { margin: 1.5rem 0; }
    figcaption, .meta { color: #57534e; font: 14px/1.4 ui-sans-serif, system-ui, sans-serif; }
    table { border-collapse: collapse; width: 100%; font: 14px/1.4 ui-sans-serif, system-ui, sans-serif; }
    th, td { border-bottom: 1px solid #e7e5e4; text-align: left; padding: 0.4rem 0.5rem; vertical-align: top; }
    .status { font-weight: 600; }
    blockquote { border-left: 3px solid #9a3412; margin: 1.5rem 0; padding: 0.2rem 1rem; color: #44403c; }
  </style>
</head>
<body>
${body}
</body>
</html>`
}

// content-flow/topics.csv is the single source of truth; posts/<slug>/meta.json holds what the workflow produced.
const topicsPath = join(repo, 'content-flow', 'topics.csv')
const posts = parseCsv(readFileSync(topicsPath, 'utf8'))
  .filter((row) => row.destination === 'blog_new' || row.destination === 'blog_update')
  .map((row) => {
    const slug = row.slug?.trim() ?? ''
    const metaPath = join(postsDir, slug, 'meta.json')
    const meta = slug && existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, 'utf8')) : {}
    return { ...row, slug, title: meta.title || row.topic, excerpt: meta.excerpt || row.proposal }
  })
mkdirSync(previewDir, { recursive: true })

const indexRows = posts
  .map((post) => {
    const slug = post.slug
    const href = slug && articleFor(slug) ? `${slug}.html` : ''
    const titleCell = href
      ? `<a href="${escapeHtml(href)}">${escapeHtml(post.title)}</a>`
      : escapeHtml(post.title)
    return `<tr><td class="status">${escapeHtml(post.status)}</td><td>${titleCell}</td><td>${escapeHtml(post.source)}</td><td>${escapeHtml(slug)}</td><td>${escapeHtml(post.excerpt)}</td></tr>`
  })
  .join('\n')

writeFileSync(
  join(previewDir, 'index.html'),
  page(
    'Blog drafts',
    `<h1>Blog drafts</h1>
<p class="meta">One row per blog topic in content-flow/topics.csv. Open a title to read the draft and its images.</p>
<table>
<thead><tr><th>Status</th><th>Title</th><th>Source</th><th>Slug</th><th>Excerpt or proposal</th></tr></thead>
<tbody>
${indexRows}
</tbody>
</table>`
  )
)

for (const post of posts) {
  const slug = post.slug
  if (!slug) continue
  const article = articleFor(slug)
  if (!article) continue
  // New posts keep one cover (also used as OG) in images/; older posts have cover.png and og.png at the root.
  const imagesCover = join(postsDir, slug, 'images', 'cover.png')
  const cover = join(postsDir, slug, 'cover.png')
  const og = join(postsDir, slug, 'og.png')
  const shots = existsSync(imagesCover)
    ? `<figure><img src="../${postsName}/${slug}/images/cover.png" alt="Cover"><figcaption>Cover and OG</figcaption></figure>`
    : [
        existsSync(cover)
          ? `<figure><img src="../${postsName}/${slug}/cover.png" alt="Cover"><figcaption>Cover</figcaption></figure>`
          : '',
        existsSync(og)
          ? `<figure><img src="../${postsName}/${slug}/og.png" alt="OG"><figcaption>OG</figcaption></figure>`
          : ''
      ].join('\n')
  const { front, body: markdown } = splitFrontMatter(readFileSync(article.path, 'utf8'))
  // Body images in article.md use paths relative to the post folder (images/body-1.png); an uploaded
  // Markdown post uses paths relative to its own file.
  const body = article.uploaded
    ? markdownToHtml(markdown).replace(/src="(?!https?:|\/|data:)([^"]+)"/g, (_, src) => {
        return `src="${relative(previewDir, join(dirname(article.path), src))
          .split('\\')
          .join('/')}"`
      })
    : markdownToHtml(markdown).replaceAll('src="images/', `src="../${postsName}/${slug}/images/`)
  const frontBlock = front
    ? `<details class="meta"><summary>Front matter (${escapeHtml(relative(repo, article.path))})</summary><pre>${escapeHtml(front)}</pre></details>`
    : ''
  // The SEO pack (fields.json) and the last review stay local until the upload, so the text approval happens here.
  const seoPath = join(postsDir, slug, 'fields.json')
  const seo = existsSync(seoPath) ? JSON.parse(readFileSync(seoPath, 'utf8')) : null
  // Every field that goes out with the post besides the body, so the text approval covers all of them.
  const list = (items) => (items?.length ? items.join(' · ') : '')
  const seoBlock = seo
    ? `<section class="meta">
<h2>Post fields</h2>
<table>
${[
  ['Title', seo.title],
  ['SEO title', seo.seoTitle ? `${seo.seoTitle} (${seo.seoTitle.length})` : ''],
  ['Slug', seo.slug],
  ['Language', seo.language],
  ['Excerpt', seo.excerpt ? `${seo.excerpt} (${seo.excerpt.length})` : ''],
  [
    'SEO description',
    seo.seoDescription ? `${seo.seoDescription} (${seo.seoDescription.length})` : ''
  ],
  ['Author', seo.author?.name],
  ['Published at', seo.publishedAt],
  ['Updated at', seo.updatedAt],
  ['Topics', list(seo.topics?.map((topic) => topic.title || topic._ref))],
  ['Cover alt', seo.coverAlt],
  ['OG alt', seo.ogAlt],
  ['Primary keyword', seo.primaryKeyword],
  ['Secondary keywords', list(seo.secondaryKeywords)]
]
  .filter(([, value]) => value)
  .map(([label, value]) => `<tr><th>${label}</th><td>${escapeHtml(String(value))}</td></tr>`)
  .join('\n')}
</table>
${
  Array.isArray(seo.quickSummary) && seo.quickSummary.length
    ? `<h3>Quick summary</h3><ul>${seo.quickSummary.map((line) => `<li>${inline(line)}</li>`).join('')}</ul>`
    : ''
}
</section>`
    : ''
  const faqBlock =
    Array.isArray(seo?.faq) && seo.faq.length
      ? `<h2>FAQ</h2>\n${seo.faq.map((item) => `<h3>${escapeHtml(item?.question || '')}</h3><p>${inline(item?.answer || '')}</p>`).join('\n')}`
      : ''
  const relatedBlock =
    Array.isArray(seo?.relatedArticles) && seo.relatedArticles.length
      ? `<h2>Related articles</h2><ol>${seo.relatedArticles
          .map((raw) => (typeof raw === 'string' ? { slug: raw } : raw || {}))
          .map(
            (item) =>
              `<li>${escapeHtml(item.title || item.slug || item._ref || '')}${item.slug ? ` <span class="meta">/blog/${escapeHtml(item.slug)}</span>` : ''}</li>`
          )
          .join('')}</ol>`
      : ''
  const reviewPath = join(postsDir, slug, 'review.md')
  const reviewBlock = existsSync(reviewPath)
    ? `<details class="meta"><summary>Last review</summary>${markdownToHtml(readFileSync(reviewPath, 'utf8'))}</details>`
    : ''
  const html = page(
    post.title || slug,
    `<p class="meta"><a href="index.html">All drafts</a> · ${escapeHtml(post.status)} · ${escapeHtml(slug)}</p>
<h1>${escapeHtml(post.title || slug)}</h1>
${reviewBlock}
${seoBlock}
${frontBlock}
${shots}
${body}
${faqBlock}
${relatedBlock}`
  )
  const out = join(previewDir, `${slug}.html`)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, html)
}

console.log(`Wrote ${join(previewDir, 'index.html')}`)
