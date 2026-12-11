import { AnimatePresence, motion } from 'motion/react'
import type { Task } from '../lib/types'
import './Tasks.css'

const SIGN: Record<Task['status'], string> = {
  pending: '○',
  running: '',
  done: '✓',
  failed: '✗',
  skipped: '–',
}

// -------- The live task list: the same honest steps every time (api/flow/tasks.py) --------
export function Tasks({ tasks }: { tasks: Task[] }) {
  return (
    <ul className="tasks" aria-live="polite">
      {tasks.map((task) => (
        <li key={task.id} className={`task task-${task.status}`}>
          <span className="task-sign" aria-hidden="true">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={task.status}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                {task.status === 'running' ? <span className="dot" /> : SIGN[task.status]}
              </motion.span>
            </AnimatePresence>
          </span>
          <span>
            {task.status === 'skipped' && task.id === 'fix' ? 'No fixes needed' : task.label}
            <span className="sr-only">, {task.status}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
