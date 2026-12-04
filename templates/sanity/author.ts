import { defineField, defineType } from 'sanity'

export const authorType = defineType({
  name: 'author',
  title: 'Author',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      validation: (rule) => rule.required()
    }),
    defineField({
      name: 'url',
      title: 'Profile URL',
      type: 'url'
    }),
    defineField({
      name: 'sameAs',
      title: 'Same as',
      description: 'LinkedIn, X or other profile URLs, used as sameAs in the structured data.',
      type: 'array',
      of: [{ type: 'url' }]
    })
  ],
  preview: {
    select: { title: 'name' }
  }
})
