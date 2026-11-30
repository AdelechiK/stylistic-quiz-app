export async function share(payload: { title: string; text?: string; url?: string }): Promise<void> {
  if (typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      await navigator.share(payload)
      return
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
    }
  }
  const value = payload.url ?? payload.text ?? ''
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(value)
    return
  }
  throw new Error('Sharing is unavailable')
}
