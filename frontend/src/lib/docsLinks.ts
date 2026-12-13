import { defaultUrlTransform } from 'react-markdown'

// -------- Links in the paper: files in docs/ open on GitHub; unsafe schemes are dropped --------
const DOCS = 'https://github.com/rastodevv/ShortHand/blob/main/docs/'

/** Links in the paper point at files in docs/; on the site they open those files on GitHub. */
export function toDocsLink(href: string): string {
  return /^[a-z]+:/i.test(href) || href.startsWith('#') ? href : DOCS + href.replace(/^\.\//, '')
}

/** The link as shown: rewritten to GitHub, then react-markdown's own filter, which drops
 * unsafe schemes such as javascript: (a custom urlTransform replaces that filter otherwise). */
export const paperLink = (url: string) => defaultUrlTransform(toDocsLink(url))
