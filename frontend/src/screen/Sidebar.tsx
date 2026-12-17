import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useConversation } from '../lib/conversation'
import { useSession } from '../lib/session'
import { countdown } from '../lib/time'
import type { Generation } from '../lib/types'
import { useNow } from '../lib/useNow'
import { PlusIcon, SearchIcon } from './icons'

// -------- The sidebar: new skill, the pages, recent skills, the quota and the account --------
function Quota() {
  const { me } = useSession()
  const now = useNow()
  if (!me || me.role === 'admin') return null
  const waiting = (['single', 'workflow'] as const).find((k) => me.quota[k].left === 0 && me.quota[k].next_at)
  const chat = me.quota.chat
  return (
    <div className="quota">
      {waiting ? `Next ${waiting === 'single' ? 'skill' : 'workflow'} in ${countdown(new Date(me.quota[waiting].next_at!).getTime() - now.getTime())}` : 'Skill and workflow ready'}
      {chat && (
        <>
          <br />
          {chat.left ?? chat.limit} of {chat.limit} messages left today
          <div className="bar" aria-hidden="true">
            <i style={{ width: `${(100 * (chat.left ?? chat.limit)) / chat.limit}%` }} />
          </div>
        </>
      )}
    </div>
  )
}

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const c = useConversation()
  const { email, me, signOut } = useSession()
  const navigate = useNavigate()
  const [recent, setRecent] = useState<Generation[]>([])
  const finished = c.job.phase === 'done'

  useEffect(() => {
    if (email) api.generations().then((rows) => setRecent(rows.slice(0, 5)), () => setRecent([]))
  }, [email, finished])

  // Pages open as pop-ups over the drawer, so it stays open and focus can come back to the link.
  const link = (to: string, label: string) => <NavLink to={to}>{label}</NavLink>
  return (
    <aside id="side" className={open ? 'open' : undefined} aria-label="Sidebar">
      <div className="brand">Shorthand</div>
      <button
        type="button"
        className="new"
        disabled={c.busy || c.talking}
        onClick={() => {
          c.reset()
          navigate('/')
          onClose()
          document.getElementById('in')?.focus()
        }}
      >
        <PlusIcon />
        New skill
      </button>
      <button type="button" className="find" onClick={() => dispatchEvent(new Event('palette'))}>
        <SearchIcon />
        Search
        <kbd>Ctrl K</kbd>
      </button>
      <nav aria-label="Pages">
        {email && link('/skills', 'My skills')}
        {link('/gallery', 'Gallery')}
        {link('/standards', 'Standards')}
        {link('/paper', 'Paper')}
        {me?.role === 'admin' && link('/admin', 'Review')}
      </nav>
      {email && recent.length > 0 && (
        <>
          <small id="recent-label">Recent</small>
          <nav aria-labelledby="recent-label">
            {recent.map((g) => (
              <NavLink key={g.id} to={`/skills/${encodeURIComponent(g.id)}`} onClick={onClose}>
                {g.name}
              </NavLink>
            ))}
          </nav>
        </>
      )}
      <div className="bottom">
        <Quota />
        {email ? (
          <button
            type="button"
            onClick={() => {
              onClose()
              signOut()
            }}
          >
            Sign out
          </button>
        ) : (
          link('/sign-in', 'Sign in')
        )}
      </div>
    </aside>
  )
}
