export async function share(payload: { title: string; text?: string; url?: string }): Promise<void> {
  if (typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      await navigator.share(payload)
      return
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
    }
  }
  const value = [payload.text, payload.url].filter(Boolean).join(' ')
  if (value && typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(value)
    return
  }
  throw new Error('Sharing is unavailable')
}

export function isNativeShareAvailable(): boolean {
  return typeof navigator !== 'undefined' && 'share' in navigator
}

export function appUrl(): string {
  const { origin, pathname } = window.location
  const base = pathname.replace(/privacy\/?$/, '')
  return origin + (base.endsWith('/') ? base : `${base}/`)
}

export function quizShareText(): string {
  return 'Stylistic Devices Quiz, delivered by Oni.'
}

export function resultShareText(percent: number): string {
  return `I scored ${percent}% on the Stylistic Devices Quiz!`
}
