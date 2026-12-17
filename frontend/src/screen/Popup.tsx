import { useEffect, useRef, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Scroller } from './Scroller'

// -------- A page as a pop-up over the screen. Its address stays; closing goes back to the chat --------
export function Popup({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal()
    dispatchEvent(new Event('popup')) // the cursor moves above the pop-up
  }, [])

  return (
    <dialog ref={dialog} className={wide ? 'wide' : undefined} aria-labelledby="dt" onClose={() => navigate('/')}>
      <h2 id="dt">{title}</h2>
      <Scroller>{children}</Scroller>
      <button type="button" className="btn close" onClick={() => dialog.current!.close()}>
        Close
      </button>
    </dialog>
  )
}
