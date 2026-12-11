// -------- Errors: the API's own message, never a raw exception --------
export class ApiError extends Error {
  status: number
  nextAt?: string
  constructor(status: number, detail: unknown) {
    const d = detail as { message?: string; next_at?: string } | string | undefined
    super(typeof d === 'string' ? d : (d?.message ?? 'Something went wrong. Try again.'))
    this.status = status
    this.nextAt = typeof d === 'object' ? d?.next_at : undefined
  }
}
