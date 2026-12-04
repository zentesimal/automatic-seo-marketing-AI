# Sanity schema for the blog (optional)

A minimal blog schema for Sanity Studio v3, for `cms.store` `sanity` (the default store, `markdown`, needs no schema). Use it only if you start a blog from scratch. If you already have a blog schema, keep it and fill `cms.field_map` in `content-flow/config.json` instead (see below).

## What is here

| File          | Types                                                                       |
| ------------- | --------------------------------------------------------------------------- |
| `post.ts`     | `post`: the blog post the flow reads and writes                             |
| `author.ts`   | `author`: name, profile URL, other profiles                                 |
| `topic.ts`    | `topic`: title and slug, used to group posts                                |
| `redirect.ts` | `redirect`: from path, to path, permanent; created when a post's slug moves |
| `objects.ts`  | body blocks: `table`, `quote`, `callout`, `cta`, `embed`, and `faqItem`     |
| `index.ts`    | `schemaTypes`, every type above in one list                                 |

The `post` fields are `title`, `slug`, `language`, `excerpt`, `seoTitle`, `seoDescription`, `coverImage` (with `alt`), `ogImage` (with `alt`), `author`, `publishedAt`, `updatedAt`, `topics`, `body`, `quickSummary`, `faq` and `relatedArticles`. The body is Portable Text with H2 and H3 headings, lists, links, images with alt text and the blocks in `objects.ts`.

## Add it to a Studio

1. Copy this folder into your Studio, for example as `schemaTypes/`.
2. In `sanity.config.ts`, import the list and pass it to the schema:

   ```ts
   import { defineConfig } from 'sanity'
   import { schemaTypes } from './schemaTypes'

   export default defineConfig({
     // projectId, dataset, plugins...
     schema: { types: schemaTypes }
   })
   ```

   If the Studio already has types, add these to its list instead (`[...yourTypes, ...schemaTypes]`). Rename any type that clashes with one you have.

3. Deploy the schema (`npx sanity schema deploy`, or `npx sanity deploy` for a hosted Studio) so the Sanity MCP server can read it.
4. Leave `cms.blog_document_type` as `post` and `cms.field_map` as it ships: every field has the same name.

Your site still has to render these fields (title, body blocks, cover, structured data from `faq`, `publishedAt` and `updatedAt`, and the redirects). The schema only gives the flow a place to write them.

## Already have a blog schema

Keep it. Set `cms.blog_document_type` to your post type and map each field the flow uses to yours in `cms.field_map`. Leave a field empty when your schema has nothing like it: the flow skips it and names it once in the reply or the run summary, and never invents a field. A field inside an object takes a dotted path, for example `seo.metaTitle`.

The setup step reads your schema with the Sanity MCP `get_schema` tool and proposes the map for you to confirm.
