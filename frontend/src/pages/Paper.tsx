import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import paper from '../../../docs/PAPER.md?raw'
import { useTitle } from '../lib/useTitle'
import './Paper.css'

// -------- The research paper: docs/PAPER.md, rendered as text (react-markdown never runs HTML) --------
const DOCS = 'https://github.com/rastodevv/ShortHand/blob/main/docs/'

/** Links in the paper point at files in docs/; on the site they open those files on GitHub. */
export function toDocsLink(href: string): string {
  return /^[a-z]+:/i.test(href) || href.startsWith('#') ? href : DOCS + href.replace(/^\.\//, '')
}

export function Paper() {
  useTitle('Research paper')
  return (
    <article className="paper page">
      <Markdown remarkPlugins={[remarkGfm]} urlTransform={(url) => toDocsLink(url)}>
        {paper}
      </Markdown>
    </article>
  )
}
