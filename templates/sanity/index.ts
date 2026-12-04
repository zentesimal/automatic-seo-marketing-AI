import { authorType } from './author'
import { calloutType, ctaType, embedType, faqItemType, quoteType, tableType } from './objects'
import { postType } from './post'
import { redirectType } from './redirect'
import { topicType } from './topic'

export const schemaTypes = [
  postType,
  authorType,
  topicType,
  redirectType,
  quoteType,
  ctaType,
  embedType,
  calloutType,
  faqItemType,
  tableType
]
