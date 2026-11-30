import { useEffect, useState, type CSSProperties } from 'react'

interface RingProps {
  score: number
  total: number
  percent: number
}

const COUNT_MS = 900

export function Ring({ score, total, percent }: RingProps) {
  const clamped = Math.max(0, Math.min(100, percent))
  const ringColor = clamped >= 80 ? 'var(--good)' : clamped >= 50 ? 'var(--gold)' : 'var(--bad)'
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setProgress(1)
      return
    }
    let raf = 0
    let snap = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_MS)
      setProgress(1 - (1 - t) ** 3)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    // rAF может не тикать (фоновая вкладка) — страховка добивает до финала.
    snap = window.setTimeout(() => setProgress(1), COUNT_MS + 300)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(snap)
    }
  }, [score, total])

  const style = {
    '--ring-fill': `${clamped * 3.6 * progress}deg`,
    '--ring-color': ringColor,
  } as CSSProperties
  return (
    <div
      className="ring"
      style={style}
      role="img"
      aria-label={`${score} of ${total}, ${Math.round(percent)} percent`}
    >
      <span className="ring-inner" aria-hidden="true" />
      <span className="ring-content">
        <span className="ring-score tnum">{Math.round(score * progress)}</span>
        <span className="ring-total tnum">of {total}</span>
      </span>
    </div>
  )
}
