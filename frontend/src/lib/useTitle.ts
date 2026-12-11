import { useEffect } from 'react'

/** Name the browser tab after the page. */
export function useTitle(page: string) {
  useEffect(() => {
    document.title = page ? `${page} | Shorthand` : 'Shorthand'
  }, [page])
}
