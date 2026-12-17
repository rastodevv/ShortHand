import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { memo, useState, type ReactNode } from 'react'
import { Scroller } from './Scroller'
import { copy, frontMatter } from './files'

// -------- A file: code with line numbers, or a preview; tabs when there are several --------
export const Code = memo(function Code({ text, label }: { text: string; label?: string }) {
  const lines = text.replace(/\n$/, '').split('\n')
  return (
    <pre className="code" aria-label={label}>
      {text === '' ? (
        <>
          {[60, 85, 45].map((w) => (
            <span key={w} className="skel" style={{ width: `${w}%` }} />
          ))}
        </>
      ) : (
        lines.map((line, i) => (
          <div key={i} className={line.startsWith('#') ? 'h' : undefined}>
            <span>{line}</span>
          </div>
        ))
      )}
    </pre>
  )
})

/** The front matter as a table, then the rest as markdown (react-markdown never runs HTML). */
function Preview({ text: raw }: { text: string }) {
  const text = raw.replace(/\r\n/g, '\n') // a file saved on Windows
  const front = /^---\n([\s\S]*?)\n---\n?/.exec(text)
  const pairs = front ? frontMatter(front[1]) : []
  return (
    <div className="md">
      {pairs.length > 0 && (
        <dl>
          {pairs.map(([k, v], i) => (
            <div key={i} style={{ display: 'contents' }}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <Markdown remarkPlugins={[remarkGfm]}>{text.slice(front?.[0].length ?? 0)}</Markdown>
    </div>
  )
}

type Tab = { path: string; label: string; text: string }

/** The panel's body: file tabs, Preview or Raw, Copy and Download, and anything below. */
export function FileView({
  tabs,
  current,
  onTab,
  download,
  filename,
  note,
  children,
}: {
  tabs: Tab[]
  current: string | null
  onTab: (path: string) => void
  download?: () => void
  filename?: string
  note?: string
  children?: ReactNode
}) {
  const [mode, setMode] = useState<'preview' | 'raw'>('preview')
  const file = tabs.find((t) => t.path === current) ?? tabs[0]
  return (
    <>
      {tabs.length > 1 && (
        <div className="ptabs" role="tablist" aria-label="Files">
          {tabs.map((t) => (
            <button key={t.path} type="button" role="tab" aria-selected={t === file} onClick={() => onTab(t.path)}>
              {t.label}
            </button>
          ))}
        </div>
      )}
      <div className="pbar">
        {file && (
          <>
            <button type="button" className="btn" aria-pressed={mode === 'preview'} onClick={() => setMode('preview')}>
              Preview
            </button>
            <button type="button" className="btn" aria-pressed={mode === 'raw'} onClick={() => setMode('raw')}>
              Raw
            </button>
            <button type="button" className="btn" onClick={() => copy(file.text)}>
              Copy
            </button>
          </>
        )}
        {download && (
          <button type="button" className="btn" onClick={download}>
            Download<span className="sr-only"> {filename}</span>
          </button>
        )}
      </div>
      <Scroller contentClass="pbody" resetKey={`${file?.path}:${mode}`}>
        {note && <p className="note">{note}</p>}
        {file && (mode === 'preview' ? <Preview text={file.text} /> : <Code text={file.text} label={file.label} />)}
        {children}
      </Scroller>
    </>
  )
}
