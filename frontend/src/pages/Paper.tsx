import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import paper from '../../../docs/PAPER.md?raw'
import { paperLink } from '../lib/docsLinks'
import { useTitle } from '../lib/useTitle'
import { Board } from '../station/Board'
import './Paper.css'

// -------- The research paper: docs/PAPER.md, rendered as text (react-markdown never runs HTML) --------
export function Paper() {
  useTitle('Research paper')
  return (
    <Board title="Paper">
      <article className="paper page">
        <Markdown remarkPlugins={[remarkGfm]} urlTransform={paperLink}>
          {paper}
        </Markdown>
      </article>
    </Board>
  )
}
