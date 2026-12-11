import { useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { marksFor } from '../components/marks'
import { Scramble } from '../components/Scramble'
import { Sheet } from '../components/Sheet'
import { SAMPLE_SKILL } from '../lib/demo'
import { useTitle } from '../lib/useTitle'
import './Home.css'

// -------- Home: the split. Left explains; right is a real skill Shorthand wrote, replayed. --------
function useTyped(text: string, startAfter = 900): string {
  const reduce = useReducedMotion()
  const [count, setCount] = useState(reduce ? text.length : 0)
  useEffect(() => {
    if (reduce) return setCount(text.length)
    let id = 0
    const wait = setTimeout(() => {
      id = window.setInterval(() => {
        setCount((n) => {
          if (n >= text.length) clearInterval(id)
          return Math.min(text.length, n + 9)
        })
      }, 16)
    }, startAfter)
    return () => {
      clearTimeout(wait)
      clearInterval(id)
    }
  }, [text, startAfter, reduce])
  return text.slice(0, count)
}

export function Home() {
  useTitle('')
  const typed = useTyped(SAMPLE_SKILL)
  const done = typed.length === SAMPLE_SKILL.length

  return (
    <div className="home">
      <section className="home-left">
        <div className="home-top">
          <h1 className="display">
            <Scramble text="Describe a task. Get a skill your agent can follow." />
          </h1>
          <p className="home-lede">
            Shorthand plans the skill, writes its SKILL.md, checks it against the Agent Skills
            rules and gives you the file. For bigger jobs it writes a workflow that chains
            several skills, and writes the ones you don't have yet.
          </p>
        </div>
        <div className="home-bottom">
          <ol className="home-steps">
            <li>You describe the task, in your own words.</li>
            <li>Shorthand plans it. You pick one skill or a workflow.</li>
            <li>It writes the files and checks every rule, fixing them up to twice.</li>
          </ol>
          <div className="home-actions">
            <Link to="/create" className="btn">
              Start writing
            </Link>
            <span className="small muted">Set in Fragment Mono</span>
          </div>
        </div>
      </section>
      <section className="home-right" aria-label="Example: a skill Shorthand wrote">
        <Sheet
          fill
          text={typed}
          writing={!done}
          marks={done ? marksFor('single', []) : []}
          label={
            done ? (
              <span className="muted">weekly-git-changelog.md, written in 37.8 s in a real run</span>
            ) : (
              <>
                <span>weekly-git-changelog.md</span>
                <span className="home-live">
                  <span className="dot" /> Writing
                </span>
              </>
            )
          }
        />
      </section>
    </div>
  )
}
