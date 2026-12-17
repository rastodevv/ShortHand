import { useMatch } from 'react-router-dom'
import { api, save } from '../lib/api'
import { useConversation } from '../lib/conversation'
import { filesOf } from '../lib/job'
import { useSession } from '../lib/session'
import { GalleryFile } from '../pages/Gallery'
import { SkillView } from '../pages/Skills'
import { FileView } from './FileView'
import { CloseIcon } from './icons'
import { fileLabel } from './files'
import { toast } from './notify'

// -------- The file panel: the skill being made, a saved skill, or a gallery skill --------
function JobFiles({ path, onTab }: { path: string; onTab: (path: string) => void }) {
  const { job } = useConversation()
  const files = filesOf(job)
  const tabs = Object.entries(files).map(([p, text]) => ({ path: p, label: fileLabel(p), text }))
  const ok = job.phase === 'done' && job.result?.ok
  return (
    <FileView
      tabs={tabs}
      current={path}
      onTab={onTab}
      filename={job.result?.filename}
      note={job.phase === 'running' ? 'Still being written.' : undefined}
      download={
        ok
          ? () => {
              toast(`Downloading ${job.result!.filename}`)
              api.jobFile(job.jobId!).then(save, () => toast("Couldn't download the file. Try again."))
            }
          : undefined
      }
    />
  )
}

export function Panel({ jobPath, onTab, onClose }: { jobPath: string | null; onTab: (path: string) => void; onClose: () => void }) {
  const { email } = useSession()
  const skill = useMatch('/skills/:id')
  const gallery = useMatch('/gallery/:name')
  const open = (email && skill) || gallery || jobPath !== null
  if (!open) return null
  return (
    <section id="panel" aria-label="Skill panel">
      <div className="phead">
        <h2 id="rt" tabIndex={-1}>
          {skill && email ? 'Saved skill' : gallery ? 'Gallery' : 'Your skill'}
        </h2>
        <button type="button" className="btn x" id="close" aria-label="Close panel" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
      {skill && email ? (
        <SkillView key={skill.pathname} id={skill.params.id!} />
      ) : gallery ? (
        <GalleryFile key={gallery.pathname} name={gallery.params.name!} />
      ) : (
        <JobFiles path={jobPath!} onTab={onTab} />
      )}
    </section>
  )
}
