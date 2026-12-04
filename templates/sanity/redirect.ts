import { defineField, defineType } from 'sanity'

// One document per moved URL. Your site reads these and answers with a redirect.
// The flow creates one when the slug of a published post changes.
const pathRule = (value: string | undefined) => {
  if (!value) {
    return true
  }
  if (!value.startsWith('/')) {
    return 'Must start with /'
  }
  return true
}

export const redirectType = defineType({
  name: 'redirect',
  title: 'Redirect',
  type: 'document',
  fields: [
    defineField({
      name: 'fromPath',
      title: 'From path',
      description: 'Path on your site, for example /blog/old-slug',
      type: 'string',
      validation: (rule) => rule.required().custom(pathRule)
    }),
    defineField({
      name: 'toPath',
      title: 'To path',
      description: 'Destination path, for example /blog/new-slug',
      type: 'string',
      validation: (rule) => rule.required().custom(pathRule)
    }),
    defineField({
      name: 'permanent',
      title: 'Permanent (301/308)',
      type: 'boolean',
      initialValue: true
    })
  ],
  preview: {
    select: { title: 'fromPath', subtitle: 'toPath' }
  }
})
