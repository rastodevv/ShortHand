// -------- Server-Sent Events: the API streams over POST, so EventSource can't be used --------
export type ApiEvent = { type: string; [key: string]: unknown }

/** Feed text chunks in; get back every complete event. Keeps the unfinished tail. */
export function sseParser(onEvent: (event: ApiEvent) => void) {
  let buffer = ''
  return (chunk: string) => {
    buffer += chunk.replace(/\r\n/g, '\n')
    let end
    while ((end = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, end)
      buffer = buffer.slice(end + 2)
      const data = block
        .split('\n')
        .filter((line) => line.startsWith('data: '))
        .map((line) => line.slice(6))
        .join('\n')
      if (data) onEvent(JSON.parse(data))
    }
  }
}
