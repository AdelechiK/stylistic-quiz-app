import { useEffect, useRef } from 'react'

type OniExpression = 'neutral' | 'interested'

interface OniLogoProps {
  size?: number
  expression?: OniExpression
}

const EYE_WIDTH = 15
const EYE_HEIGHT = 24
const EYE_RADIUS = EYE_WIDTH / 2
const EYE_LEFT_X = 23
const EYE_RIGHT_X = 44
const EYE_Y = 29.5
const EYE_CENTER_Y = EYE_Y + EYE_HEIGHT / 2

const MAX_ROTATE_DEG = 20
const MAX_GAZE_X = 16
const MAX_GAZE_Y = 11
const GLANCE_X = 14
const GLANCE_Y = 10
// Суммарный сдвиг (курсор + оглядывание) клампится радиально: дальний угол
// глаза (28 юнитов от центра) плюс сдвиг должен укладываться в радиус 48.
const MAX_OFFSET = 14
const GLANCE_HOLD_MS = 900
const BLINK_CLOSED_MS = 90
const EASE = 0.12
const BLINK_EASE = 0.4
const DEG = 180 / Math.PI
const ORBIT_SCALE = 0.16

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min)

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const wrap180 = (angle: number) => ((angle + 180) % 360 + 360) % 360 - 180

export function OniLogo({ size = 140, expression = 'neutral' }: OniLogoProps) {
  const moveRef = useRef<SVGGElement>(null)
  const blinkRef = useRef<SVGGElement>(null)

  useEffect(() => {
    const moveEl = moveRef.current
    const blinkEl = blinkRef.current
    if (!moveEl || !blinkEl) return

    const canTrack = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const interested = expression === 'interested'

    let gazeX = 0
    let gazeY = 0
    let gazeRot = 0
    let glanceX = 0
    let glanceY = 0
    let glanceRot = 0
    let blinkTarget = 1
    let raf = 0
    let disposed = false
    const timers: number[] = []
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!disposed) fn()
      }, ms)
      timers.push(id)
    }

    const baseX = interested ? 3 : 0
    const baseY = interested ? -4 : 0
    const baseRot = interested ? -5 : 0

    // Орбитальная модель: глаза едут к цели по прямой, а пара при этом
    // огибает центр блоба в сторону цели — угол наклона следует за
    // направлением взгляда, без единого «застрявшего» градуса.
    const aim = (nx: number, ny: number, maxX: number, maxY: number) => {
      const amp = Math.min(1, Math.hypot(nx, ny))
      const theta = Math.atan2(ny, nx) * DEG
      const orbit = wrap180(theta + 90) * ORBIT_SCALE * amp
      return {
        x: nx * maxX * amp,
        y: ny * maxY * amp,
        rot: clamp(orbit, -MAX_ROTATE_DEG, MAX_ROTATE_DEG),
      }
    }

    const onMouseMove = (event: MouseEvent) => {
      const rect = moveEl.ownerSVGElement?.getBoundingClientRect()
      if (!rect || rect.width === 0) return
      const nx = clamp((event.clientX - rect.left - rect.width / 2) / (rect.width / 2), -1, 1)
      const ny = clamp((event.clientY - rect.top - rect.height / 2) / (rect.height / 2), -1, 1)
      const t = aim(nx, ny, MAX_GAZE_X, MAX_GAZE_Y)
      gazeX = t.x
      gazeY = t.y
      gazeRot = t.rot
    }
    const resetGaze = () => {
      gazeX = 0
      gazeY = 0
      gazeRot = 0
    }
    const onMouseOut = (event: MouseEvent) => {
      if (!event.relatedTarget) resetGaze()
    }

    if (canTrack && !reduced) {
      window.addEventListener('mousemove', onMouseMove, { passive: true })
      document.addEventListener('mouseout', onMouseOut)
      window.addEventListener('blur', resetGaze)
    }

    const scheduleBlink = () => {
      const [min, max] = reduced ? [4000, 4000] : interested ? [3500, 6000] : [2200, 4500]
      later(() => {
        blinkTarget = 0.08
        later(() => {
          blinkTarget = 1
          scheduleBlink()
        }, BLINK_CLOSED_MS)
      }, randomBetween(min, max))
    }
    scheduleBlink()

    if (!reduced) {
      // Оглядывание по углам: верх-лево, верх-право, низ-лево, низ-право.
      const corners = [
        { nx: -1, ny: -1 },
        { nx: 1, ny: -1 },
        { nx: -1, ny: 1 },
        { nx: 1, ny: 1 },
      ]
      const scheduleGlance = () => {
        later(() => {
          const corner = corners[Math.floor(Math.random() * corners.length)]
          const t = aim(corner.nx, corner.ny, GLANCE_X, GLANCE_Y)
          glanceX = t.x
          glanceY = t.y
          glanceRot = t.rot
          later(() => {
            glanceX = 0
            glanceY = 0
            glanceRot = 0
            scheduleGlance()
          }, GLANCE_HOLD_MS)
        }, randomBetween(4000, 7000))
      }
      scheduleGlance()
    }

    let x = baseX
    let y = baseY
    let rot = baseRot
    let blink = 1

    const frame = () => {
      if (disposed) return
      let tx = baseX + gazeX + glanceX
      let ty = baseY + gazeY + glanceY
      const mag = Math.hypot(tx, ty)
      if (mag > MAX_OFFSET) {
        tx = (tx / mag) * MAX_OFFSET
        ty = (ty / mag) * MAX_OFFSET
      }
      x += (tx - x) * EASE
      y += (ty - y) * EASE
      const rotTarget = clamp(baseRot + gazeRot + glanceRot, -MAX_ROTATE_DEG, MAX_ROTATE_DEG)
      rot += (rotTarget - rot) * EASE
      blink += (blinkTarget - blink) * BLINK_EASE
      moveEl.style.transform = `rotate(${rot.toFixed(2)}deg) translate(${x.toFixed(3)}px, ${y.toFixed(3)}px)`
      blinkEl.style.transform = `translateY(${EYE_CENTER_Y}px) scaleY(${blink.toFixed(3)}) translateY(${-EYE_CENTER_Y}px)`
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      timers.forEach((id) => window.clearTimeout(id))
      window.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseout', onMouseOut)
      window.removeEventListener('blur', resetGaze)
    }
  }, [size, expression])

  return (
    <svg
      className="oni-logo"
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      role="img"
      aria-label="Oni"
    >
      <circle cx="48" cy="48" r="48" fill="#FFFFFF" />
      <g ref={moveRef} style={{ transformOrigin: '48px 48px' }}>
        <g transform="rotate(9 48 48)" fill="#000000">
          <g ref={blinkRef}>
            <rect x={EYE_LEFT_X} y={EYE_Y} width={EYE_WIDTH} height={EYE_HEIGHT} rx={EYE_RADIUS} />
            <rect x={EYE_RIGHT_X} y={EYE_Y} width={EYE_WIDTH} height={EYE_HEIGHT} rx={EYE_RADIUS} />
          </g>
        </g>
      </g>
    </svg>
  )
}
