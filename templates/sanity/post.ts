import { defineField, defineType } from 'sanity'
import { articleBodyMembers } from './objects'

// The blog post the content flow reads and writes. Field names match the
// identity default of `cms.field_map`, so no mapping is needed with this schema.
export const postType = defineType({
  name: 'post',
  title: 'Post',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required()
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {
        source: 'title',
        maxLength: 96,
        // Unique per language, so a post and its translation can share a slug.
        isUnique: async (slug, context) => {
          const { document, getClient } = context
          if (!document?._id || !slug) {
            return true
          }
          const client = getClient({ apiVersion: '2024-01-01' })
          const id = document._id.replace(/^drafts\./, '')
          const language = (document.language as string | undefined) ?? 'en'
          const colliding = await client.fetch<string | null>(
            `*[_type == "post" && slug.current == $slug && language == $language && !(_id in [$id, $draftId])][0]._id`,
            { slug, language, id, draftId: `drafts.${id}` }
          )
          return !colliding
        }
      },
      validation: (rule) => rule.required()
    }),
    defineField({
      name: 'language',
      title: 'Language',
      description: 'Language code of the post, for example en or es.',
      type: 'string',
      initialValue: 'en',
      validation: (rule) => rule.required()
    }),
    defineField({
      name: 'excerpt',
      title: 'Excerpt',
      description: 'Used as meta description when SEO description is empty.',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required().max(300)
    }),
    defineField({
      name: 'seoTitle',
      title: 'SEO title',
      type: 'string'
    }),
    defineField({
      name: 'seoDescription',
      title: 'SEO description',
      type: 'text',
      rows: 3
    }),
    defineField({
      name: 'coverImage',
      title: 'Cover image',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt text',
          type: 'string',
          validation: (rule) => rule.required()
        })
      ],
      validation: (rule) => rule.required()
    }),
    defineField({
      name: 'ogImage',
      title: 'Open Graph image',
      description: '1200x630. Falls back to the cover image.',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt text',
          type: 'string'
        })
      ]
    }),
    defineField({
      name: 'author',
      title: 'Author',
      type: 'reference',
      to: [{ type: 'author' }],
      validation: (rule) => rule.required()
    }),
    defineField({
      name: 'publishedAt',
      title: 'Published at',
      description: 'Used as datePublished in the Article structured data.',
      type: 'datetime',
      validation: (rule) => rule.required()
    }),
    defineField({
      name: 'updatedAt',
      title: 'Updated at',
      description:
        'Set only after a meaningful content update. Used as dateModified in the Article structured data. Leave empty to fall back to the last save time.',
      type: 'datetime',
      validation: (rule) =>
        rule.custom((value, context) => {
          const publishedAt = (context.document as { publishedAt?: string } | undefined)
            ?.publishedAt
          if (value && publishedAt && new Date(value) < new Date(publishedAt)) {
            return 'Updated at cannot be earlier than Published at.'
          }
          return true
        })
    }),
    defineField({
      name: 'topics',
      title: 'Topics',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'topic' }] }]
    }),
    defineField({
      name: 'body',
      title: 'Body',
      type: 'array',
      of: articleBodyMembers,
      validation: (rule) => rule.required().min(1)
    }),
    defineField({
      name: 'quickSummary',
      title: 'Quick summary',
      description:
        '2 to 5 concrete lines a busy reader can scan, shown as a list at the top of the post. Do not copy the excerpt.',
      type: 'array',
      of: [{ type: 'string' }],
      validation: (rule) =>
        rule.max(5).custom((items) => {
          if (!items || items.length === 0) {
            return true
          }
          const filled = items.filter((item) => typeof item === 'string' && item.trim().length > 0)
          if (filled.length < 2) {
            return 'Add at least 2 summary lines, or leave the list empty.'
          }
          return true
        })
    }),
    defineField({
      name: 'faq',
      title: 'FAQ',
      description: 'Shown on the page and emitted as FAQPage structured data when present.',
      type: 'array',
      of: [{ type: 'faqItem' }]
    }),
    defineField({
      name: 'relatedArticles',
      title: 'Related articles',
      description: 'Up to 5 posts in the same language, shown at the end of the post.',
      type: 'array',
      of: [
        {
          type: 'reference',
          to: [{ type: 'post' }],
          options: {
            filter: ({ document }) => {
              const id = document._id.replace(/^drafts\./, '')
              return {
                filter: 'language == $language && !(_id in [$id, $draftId])',
                params: {
                  language: (document.language as string | undefined) ?? 'en',
                  id,
                  draftId: `drafts.${id}`
                }
              }
            }
          }
        }
      ],
      validation: (rule) => rule.max(5).unique()
    })
  ],
  preview: {
    select: {
      title: 'title',
      language: 'language',
      media: 'coverImage'
    },
    prepare({ title, language, media }) {
      return {
        title,
        subtitle: typeof language === 'string' ? language.toUpperCase() : undefined,
        media
      }
    }
  }
})
