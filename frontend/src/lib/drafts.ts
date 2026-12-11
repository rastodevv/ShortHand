// -------- Drafts: the file text, pulled out of write_file's arguments as they stream --------
// The "draft" channel is the raw JSON of every tool call, glued together:
// {"path": "SKILL.md", "content": "---\nname: ..."}{}{"summary": "..."}
// shortcut: expects "path" before "content" (the tool's own order); if a model ever swaps
// them, the sheet stays empty until the result arrives.
const START = /"path"\s*:\s*"((?:[^"\\]|\\.)*)"\s*,\s*"content"\s*:\s*"/g

/** Decode a JSON string body that may stop mid-escape. Returns the text and whether it closed. */
function readString(raw: string): { text: string; closed: boolean } {
  let text = ''
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i]
    if (c === '"') return { text, closed: true }
    if (c !== '\\') {
      text += c
      continue
    }
    const next = raw[i + 1]
    if (next === undefined) break // the escape's second half hasn't arrived yet
    if (next === 'u') {
      if (i + 6 > raw.length) break
      text += String.fromCharCode(parseInt(raw.slice(i + 2, i + 6), 16))
      i += 5
      continue
    }
    text += ({ n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' } as Record<string, string>)[next] ?? next
    i += 1
  }
  return { text, closed: false }
}

/** Every file written so far, by path. A later write of the same path (a fix) replaces it. */
export function parseDrafts(buffer: string): Record<string, string> {
  const files: Record<string, string> = {}
  for (const match of buffer.matchAll(START)) {
    const path = readString(match[1] + '"').text
    files[path] = readString(buffer.slice(match.index + match[0].length)).text
  }
  return files
}
