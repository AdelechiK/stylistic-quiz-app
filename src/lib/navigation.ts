const PRIVACY_PATH = /\/privacy\/?$/

export function isPrivacyPath(): boolean {
  return PRIVACY_PATH.test(window.location.pathname)
}

type Listener = () => void
const listeners = new Set<Listener>()

function notify() {
  listeners.forEach((listener) => listener())
}

export function subscribeLocation(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function openPrivacy() {
  if (isPrivacyPath()) return
  const url = new URL(window.location.href)
  url.pathname = url.pathname.replace(/\/?$/, '/') + 'privacy'
  window.history.pushState({ privacy: true }, '', url)
  notify()
}

export function closePrivacy() {
  if (!isPrivacyPath()) return
  const url = new URL(window.location.href)
  url.pathname = url.pathname.replace(/privacy\/?$/, '')
  window.history.pushState({ privacy: false }, '', url)
  notify()
}

export function initLocationListener() {
  window.addEventListener('popstate', notify)
  return () => window.removeEventListener('popstate', notify)
}
