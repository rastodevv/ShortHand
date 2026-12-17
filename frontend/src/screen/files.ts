import { toast } from './notify'

// -------- Small helpers for files: labels, the header, copy and save --------
// SKILL.md; a sub-skill by its name; a bundled file by its own name ("summarize.py").
export const fileLabel = (path: string) =>
  path === 'SKILL.md' ? 'SKILL.md' : path.endsWith('/SKILL.md') ? path.split('/').at(-2)! : path.split('/').at(-1)!

/** "key: value" lines; an indented line continues the value above it (YAML's ">-" blocks). */
export function frontMatter(text: string): [string, string][] {
  const pairs: [string, string][] = []
  for (const line of text.replace(/\r/g, '').split('\n')) {
    const at = line.indexOf(':')
    if (/^\s/.test(line) || at < 0) {
      if (pairs.length) pairs[pairs.length - 1][1] = `${pairs[pairs.length - 1][1]} ${line.trim()}`.trim()
    } else pairs.push([line.slice(0, at), line.slice(at + 1).trim().replace(/^[>|]-?$/, '')])
  }
  return pairs
}

export const copy = (text: string) =>
  navigator.clipboard.writeText(text).then(
    () => toast('Copied'),
    () => toast('Copying is blocked here. Select the text instead.'),
  )

/** Save text as a file through the browser's own download. */
export function saveText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }))
  Object.assign(document.createElement('a'), { href: url, download: filename }).click()
  URL.revokeObjectURL(url)
  toast(`Downloading ${filename}`)
}
