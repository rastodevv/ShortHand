import { useConversation } from '../lib/conversation'
import { toast } from './notify'

// -------- Choose a SKILL.md: read as text in the browser, never run --------
export function Attach({ label }: { label: string }) {
  const { attach } = useConversation()
  return (
    <label className="attach btn">
      <span>{label}</span>
      <input
        type="file"
        accept=".md,text/markdown,text/plain"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) attach(file).then((ok) => ok && toast(`${file.name} attached`))
          e.target.value = ''
        }}
      />
    </label>
  )
}
