import { defineArrayMember, defineField, defineType } from 'sanity'

const linkAnnotation = {
  name: 'link',
  type: 'object',
  title: 'Link',
  fields: [
    defineField({
      name: 'href',
      title: 'URL',
      type: 'url',
      validation: (rule) =>
        rule.required().uri({
          allowRelative: true,
          scheme: ['http', 'https', 'mailto']
        })
    })
  ]
}

const tableCellBlockMember = defineArrayMember({
  type: 'block',
  styles: [{ title: 'Normal', value: 'normal' }],
  lists: [],
  marks: {
    decorators: [
      { title: 'Strong', value: 'strong' },
      { title: 'Emphasis', value: 'em' }
    ],
    annotations: [linkAnnotation]
  }
})

// What the post body can hold. The flow writes headings (h2, h3), paragraphs,
// lists, links, images with alt text, quotes, callouts, calls to action, embeds
// and tables.
export const articleBodyMembers = [
  defineArrayMember({
    type: 'block',
    styles: [
      { title: 'Normal', value: 'normal' },
      { title: 'Heading 2', value: 'h2' },
      { title: 'Heading 3', value: 'h3' }
    ],
    lists: [
      { title: 'Bullet', value: 'bullet' },
      { title: 'Numbered', value: 'number' }
    ],
    marks: {
      decorators: [
        { title: 'Strong', value: 'strong' },
        { title: 'Emphasis', value: 'em' }
      ],
      annotations: [linkAnnotation]
    }
  }),
  defineArrayMember({
    type: 'image',
    options: { hotspot: true },
    fields: [
      defineField({
        name: 'alt',
        title: 'Alt text',
        type: 'string',
        validation: (rule) => rule.required()
      })
    ]
  }),
  defineArrayMember({ type: 'quote' }),
  defineArrayMember({ type: 'callout' }),
  defineArrayMember({ type: 'cta' }),
  defineArrayMember({ type: 'embed' }),
  defineArrayMember({ type: 'table' })
]

export const tableType = defineType({
  name: 'table',
  title: 'Table',
  type: 'object',
  fields: [
    defineField({
      name: 'headerRows',
      title: 'Header rows',
      type: 'number',
      initialValue: 1,
      validation: (rule) => rule.min(0).integer()
    }),
    defineField({
      name: 'rows',
      title: 'Rows',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'row',
          fields: [
            defineField({
              name: 'cells',
              title: 'Cells',
              type: 'array',
              of: [
                defineArrayMember({
                  type: 'object',
                  name: 'cell',
                  fields: [
                    defineField({
                      name: 'value',
                      title: 'Content',
                      type: 'array',
                      of: [tableCellBlockMember]
                    })
                  ]
                })
              ]
            })
          ]
        })
      ]
    })
  ],
  preview: {
    select: { rows: 'rows' },
    prepare({ rows }) {
      const count = Array.isArray(rows) ? rows.length : 0
      return {
        title: 'Table',
        subtitle: count === 1 ? '1 row' : `${count} rows`
      }
    }
  }
})

export const quoteType = defineType({
  name: 'quote',
  title: 'Quote',
  type: 'object',
  fields: [
    defineField({
      name: 'text',
      title: 'Quote',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required()
    }),
    defineField({
      name: 'attribution',
      title: 'Attribution',
      type: 'string'
    })
  ],
  preview: {
    select: { title: 'text', subtitle: 'attribution' }
  }
})

export const ctaType = defineType({
  name: 'cta',
  title: 'Call to action',
  type: 'object',
  fields: [
    defineField({
      name: 'label',
      title: 'Label',
      type: 'string',
      validation: (rule) => rule.required()
    }),
    defineField({
      name: 'href',
      title: 'URL',
      type: 'url',
      validation: (rule) =>
        rule.required().uri({ allowRelative: true, scheme: ['http', 'https', 'mailto'] })
    })
  ],
  preview: {
    select: { title: 'label', subtitle: 'href' }
  }
})

export const embedType = defineType({
  name: 'embed',
  title: 'Embed',
  type: 'object',
  fields: [
    defineField({
      name: 'url',
      title: 'URL',
      type: 'url',
      validation: (rule) => rule.required().uri({ scheme: ['http', 'https'] })
    }),
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string'
    })
  ],
  preview: {
    select: { title: 'title', subtitle: 'url' }
  }
})

export const calloutType = defineType({
  name: 'callout',
  title: 'Callout',
  type: 'object',
  fields: [
    defineField({
      name: 'tone',
      title: 'Tone',
      type: 'string',
      options: {
        list: [
          { title: 'Info', value: 'info' },
          { title: 'Success', value: 'success' },
          { title: 'Warning', value: 'warning' }
        ],
        layout: 'radio'
      },
      initialValue: 'info',
      validation: (rule) => rule.required()
    }),
    defineField({
      name: 'text',
      title: 'Text',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required()
    }),
    defineField({
      name: 'href',
      title: 'Optional link',
      type: 'url',
      validation: (rule) => rule.uri({ allowRelative: true, scheme: ['http', 'https', 'mailto'] })
    })
  ],
  preview: {
    select: { title: 'text', subtitle: 'tone' }
  }
})

export const faqItemType = defineType({
  name: 'faqItem',
  title: 'FAQ item',
  type: 'object',
  fields: [
    defineField({
      name: 'question',
      title: 'Question',
      type: 'string',
      validation: (rule) => rule.required()
    }),
    defineField({
      name: 'answer',
      title: 'Answer',
      type: 'text',
      rows: 4,
      validation: (rule) => rule.required()
    })
  ],
  preview: {
    select: { title: 'question' }
  }
})
