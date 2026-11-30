import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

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
const POINTER_IDLE_MS = 1300
const BLINK_CLOSED_MS = 90
const DEG = 180 / Math.PI
const ORBIT_SCALE = 0.16

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min)

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const wrap180 = (angle: number) => ((angle + 180) % 360 + 360) % 360 - 180

export function OniLogo({ size = 140, expression = 'neutral' }: OniLogoProps) {
  const moveRef = useRef<SVGGElement>(null)
  const blinkRef = useRef<SVGGElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    const moveEl = moveRef.current
    const blinkEl = blinkRef.current
    if (!moveEl || !blinkEl) return

    const canTrack = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const reduced = reduce === true || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const interested = expression === 'interested'

    if (reduced) {
      moveEl.style.transform = `rotate(${interested ? -5 : 0}deg) translate(${interested ? 3 : 0}px, ${interested ? -4 : 0}px)`
      blinkEl.style.transform = 'none'
      return
    }

    let gazeX = 0
    let gazeY = 0
    let gazeRot = 0
    let pointerActive = false
    let pointerIdleTimer = 0
    let glanceX = 0
    let glanceY = 0
    let glanceRot = 0
    let saccadeX = 0
    let saccadeY = 0
    let saccadeRot = 0
    let blinkTarget = 1
    let raf = 0
    let disposed = false
    let paused = document.hidden
    const timers = new Set<number>()
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id)
        if (!disposed && !paused) fn()
      }, ms)
      timers.add(id)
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
      pointerActive = true
      window.clearTimeout(pointerIdleTimer)
      pointerIdleTimer = window.setTimeout(() => {
        pointerActive = false
        gazeX = 0
        gazeY = 0
        gazeRot = 0
      }, POINTER_IDLE_MS)
    }
    const resetGaze = () => {
      window.clearTimeout(pointerIdleTimer)
      pointerActive = false
      gazeX = 0
      gazeY = 0
      gazeRot = 0
    }
    const onMouseOut = (event: MouseEvent) => {
      if (!event.relatedTarget) resetGaze()
    }
    const onVisibilityChange = () => {
      paused = document.hidden
      lastFrame = 0
      if (paused) {
        cancelAnimationFrame(raf)
        timers.forEach((id) => window.clearTimeout(id))
        timers.clear()
      } else {
        scheduleBlink()
        scheduleSaccade()
        scheduleGlance()
        raf = requestAnimationFrame(frame)
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    if (canTrack && !reduced) {
      window.addEventListener('mousemove', onMouseMove, { passive: true })
      document.addEventListener('mouseout', onMouseOut)
      window.addEventListener('blur', resetGaze)
    }

    const scheduleBlink = () => {
      later(() => {
        const doubleBlink = Math.random() < 0.18
        blinkTarget = 0.08
        later(() => {
          blinkTarget = 1
          if (doubleBlink) {
            later(() => {
              blinkTarget = 0.08
              later(() => {
                blinkTarget = 1
                scheduleBlink()
              }, BLINK_CLOSED_MS)
            }, randomBetween(110, 190))
          } else {
            scheduleBlink()
          }
        }, BLINK_CLOSED_MS)
      }, randomBetween(interested ? 3500 : 2200, interested ? 6500 : 4800))
    }
    const corners = [
      { nx: -1, ny: -1 },
      { nx: 1, ny: -1 },
      { nx: -1, ny: 1 },
      { nx: 1, ny: 1 },
    ]
    const scheduleSaccade = () => {
      later(() => {
        const corner = corners[Math.floor(Math.random() * corners.length)]
        const t = aim(corner.nx, corner.ny, randomBetween(1.5, 3.2), randomBetween(1.2, 2.6))
        saccadeX = t.x
        saccadeY = t.y
        saccadeRot = t.rot * 0.35
        later(() => {
          saccadeX = 0
          saccadeY = 0
          saccadeRot = 0
          scheduleSaccade()
        }, randomBetween(220, 420))
      }, randomBetween(1400, 3800))
    }
    const cornersForGlance = [
      { nx: -1, ny: -1 },
      { nx: 1, ny: -1 },
      { nx: -1, ny: 1 },
      { nx: 1, ny: 1 },
    ]
    const scheduleGlance = () => {
      later(() => {
        const corner = cornersForGlance[Math.floor(Math.random() * cornersForGlance.length)]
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
      }, randomBetween(5000, 9000))
    }
    let x = baseX
    let y = baseY
    let rot = baseRot
    let blink = 1
    let lastFrame = 0
    let idlePhase = Math.random() * Math.PI * 2
    glanceX = randomBetween(-2, 2)
    glanceY = randomBetween(-1.5, 1.5)
    const idleSpeed = 1 / randomBetween(1800, 2300)

    const frame = (now: number) => {
      if (disposed) return
      const delta = lastFrame === 0 ? 16.7 : Math.min(now - lastFrame, 50)
      lastFrame = now
      let tx = baseX + (pointerActive ? gazeX : 0) + glanceX + saccadeX
      let ty = baseY + (pointerActive ? gazeY : 0) + glanceY + saccadeY
      const mag = Math.hypot(tx, ty)
      if (mag > MAX_OFFSET) {
        tx = (tx / mag) * MAX_OFFSET
        ty = (ty / mag) * MAX_OFFSET
      }
      const follow = 1 - Math.exp(-delta / 145)
      const settle = 1 - Math.exp(-delta / 55)
      x += (tx - x) * follow
      y += (ty - y) * follow
      const rotTarget = clamp(baseRot + gazeRot + glanceRot + saccadeRot, -MAX_ROTATE_DEG, MAX_ROTATE_DEG)
      rot += (rotTarget - rot) * follow
      blink += (blinkTarget - blink) * settle
      idlePhase += delta * idleSpeed
      const breathX = Math.sin(idlePhase) * 0.28
      const breathY = Math.sin(idlePhase * 0.72) * 0.38
      const breathRot = Math.sin(idlePhase * 0.56) * 0.24
      moveEl.style.transform = `rotate(${(rot + breathRot).toFixed(2)}deg) translate(${(x + breathX).toFixed(3)}px, ${(y + breathY).toFixed(3)}px)`
      blinkEl.style.transform = `translateY(${EYE_CENTER_Y}px) scaleY(${blink.toFixed(3)}) translateY(${-EYE_CENTER_Y}px)`
      raf = requestAnimationFrame(frame)
    }
    if (!paused) {
      scheduleBlink()
      scheduleSaccade()
      scheduleGlance()
      raf = requestAnimationFrame(frame)
    }

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      window.clearTimeout(pointerIdleTimer)
      timers.forEach((id) => window.clearTimeout(id))
      timers.clear()
      window.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseout', onMouseOut)
      window.removeEventListener('blur', resetGaze)
    }
  }, [size, expression, reduce])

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
