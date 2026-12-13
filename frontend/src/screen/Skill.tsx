import { memo, useState, type ReactNode } from 'react'

// -------- A skill file on the paper: line by line, with Copy and Download --------
// `headings`: a file being written sets its '#' lines large; an opened one stays plain.
export const Lines = memo(function Lines({ text, headings = false }: { text: string; headings?: boolean }) {
  return (
    <pre className="file">
      {text.replace(/\n$/, '').split('\n').map((line, i) => (
        <div key={i} className={headings && line.startsWith('#') ? 'h' : undefined}>
          {line}
        </div>
      ))}
    </pre>
  )
})

export function Actions({ text, download, filename, children }: { text?: string; download?: () => void; filename?: string; children?: ReactNode }) {
  // Remembered with the text it was about, so another file starts as "Copy" again.
  const [last, setLast] = useState<{ of?: string; said: '' | 'Copied' | 'Copy failed' }>({ said: '' })
  const copied = last.of === text ? last.said : ''
  return (
    <div className="acts">
      {text !== undefined && (
        <button type="button" onClick={() => navigator.clipboard.writeText(text).then(() => setLast({ of: text, said: 'Copied' }), () => setLast({ of: text, said: 'Copy failed' }))}>
          {copied || 'Copy'}
        </button>
      )}
      {download && (
        <button type="button" onClick={download}>
          Download<span className="sr-only"> {filename}</span>
        </button>
      )}
      {children}
      <span className="sr-only" role="status">
        {copied && (copied === 'Copied' ? 'Copied.' : 'Copying is blocked here. Select the text, or download the file.')}
      </span>
    </div>
  )
}
