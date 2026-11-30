import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check, Link2, Send, Share2 } from 'lucide-react'

// Паттерн beUI bottom-sheet: drawer-tween вместо пружины (один чистый
// замедляющийся ход, без overshoot), скрим и поверхность едут на одной кривой.
const DRAWER = [0.32, 0.72, 0, 1] as const

export interface SharePayload {
  title: string
  text: string
  url: string
}

interface ShareSheetProps {
  open: boolean
  onClose: () => void
  payload: SharePayload
  onError: (message: string) => void
}

export function ShareSheet({ open, onClose, payload, onError }: ShareSheetProps) {
  const reduce = useReducedMotion()
  const [copied, setCopied] = useState(false)
  const nativeShare = typeof navigator !== 'undefined' && 'share' in navigator

  useEffect(() => {
    if (!open) return
    setCopied(false)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(payload.url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      onError('Copying is unavailable.')
    }
  }

  const openTarget = (href: string) => {
    window.open(href, '_blank', 'noopener,noreferrer')
    onClose()
  }

  const native = async () => {
    try {
      await navigator.share(payload)
      onClose()
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      onError('Sharing is unavailable.')
    }
  }

  const telegram = `https://t.me/share/url?url=${encodeURIComponent(payload.url)}&text=${encodeURIComponent(payload.text)}`
  const x = `https://twitter.com/intent/tweet?text=${encodeURIComponent(payload.text)}&url=${encodeURIComponent(payload.url)}`

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="sheet-layer">
          <motion.button
            type="button"
            className="sheet-backdrop"
            aria-label="Close"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.3, ease: DRAWER }}
          />
          <motion.div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={payload.title}
            initial={reduce ? { opacity: 0 } : { y: '100%' }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: '100%' }}
            transition={{ duration: reduce ? 0.15 : 0.42, ease: DRAWER }}
            drag={reduce ? false : 'y'}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.55 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose()
            }}
          >
            <span className="sheet-grabber" aria-hidden="true" />
            <p className="sheet-title">{payload.title}</p>
            <p className="sheet-preview">{payload.text}</p>

            <div className="sheet-rows">
              <button type="button" className="sheet-row" onClick={() => void copyLink()}>
                <span className="sheet-row-icon" aria-hidden="true">
                  {copied ? <Check size={20} strokeWidth={2} /> : <Link2 size={20} strokeWidth={2} />}
                </span>
                <span className="sheet-row-label">{copied ? 'Copied' : 'Copy link'}</span>
                {copied ? (
                  <span className="sheet-row-done" aria-hidden="true">
                    <Check size={18} strokeWidth={2.4} />
                  </span>
                ) : null}
              </button>

              <button type="button" className="sheet-row" onClick={() => openTarget(telegram)}>
                <span className="sheet-row-icon sheet-row-icon-accent" aria-hidden="true">
                  <Send size={20} strokeWidth={2} />
                </span>
                <span className="sheet-row-label">Telegram</span>
              </button>

              <button type="button" className="sheet-row" onClick={() => openTarget(x)}>
                <span className="sheet-row-icon" aria-hidden="true">
                  <span className="sheet-x">𝕏</span>
                </span>
                <span className="sheet-row-label">Post on X</span>
              </button>

              {nativeShare ? (
                <button type="button" className="sheet-row" onClick={() => void native()}>
                  <span className="sheet-row-icon" aria-hidden="true">
                    <Share2 size={20} strokeWidth={2} />
                  </span>
                  <span className="sheet-row-label">More options…</span>
                </button>
              ) : null}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
