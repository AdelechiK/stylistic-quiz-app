import type { CSSProperties } from 'react'

interface RingProps {
  score: number
  total: number
  percent: number
}

export function Ring({ score, total, percent }: RingProps) {
  const clamped = Math.max(0, Math.min(100, percent))
  const style = { '--ring-fill': `${clamped * 3.6}deg` } as CSSProperties
  return (
    <div
      className="ring"
      style={style}
      role="img"
      aria-label={`${score} of ${total}, ${Math.round(percent)} percent`}
    >
      <span className="ring-inner" aria-hidden="true" />
      <span className="ring-content">
        <span className="ring-score tnum">{score}</span>
        <span className="ring-total tnum">of {total}</span>
      </span>
    </div>
  )
}
