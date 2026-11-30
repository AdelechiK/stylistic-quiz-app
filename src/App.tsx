import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react'
import { QuizProvider, useQuiz } from './state/QuizContext'
import { Invitation } from './screens/Invitation'
import { Name } from './screens/Name'
import { Gateway } from './screens/Gateway'
import { Quiz } from './screens/Quiz'
import { Results } from './screens/Results'
import { Missed } from './screens/Missed'
import { Privacy } from './screens/Privacy'
import { initLocationListener, isPrivacyPath, subscribeLocation } from './lib/navigation'

// iOS-push: экраны едут по горизонтали без кроссфейда. На чистом чёрном фоне
// любой fade даёт двойную экспозицию или провал в чёрное («мигание»).
const DRAWER = [0.32, 0.72, 0, 1] as const

const SCREEN_ORDER: Record<string, number> = {
  invite: 0,
  name: 1,
  gateway: 2,
  quiz: 3,
  results: 4,
  missed: 5,
}

function useScreenVariants() {
  const reduce = useReducedMotion()

  const slide: Variants = {
    // Шторка: новый экран заезжает поверх неподвижного старого и полностью
    // его накрывает к концу. Интерфейсы не смешиваются и не стоят рядом.
    enter: (dir: number) => ({
      x: dir >= 0 ? '100%' : '-100%',
      opacity: 1,
      zIndex: 1,
      transition: { duration: reduce ? 0.15 : 0.5, ease: DRAWER },
    }),
    center: { x: 0, opacity: 1, zIndex: 1 },
    exit: () => ({
      x: 0,
      opacity: 1,
      zIndex: 0,
      transition: { duration: reduce ? 0.15 : 0.5, ease: DRAWER },
    }),
  }

  return slide
}

function usePrivacyRoute() {
  const [privacy, setPrivacy] = useState(isPrivacyPath)

  useEffect(() => {
    const sync = () => setPrivacy(isPrivacyPath())
    const unsubscribe = subscribeLocation(sync)
    const removePop = initLocationListener()
    return () => {
      unsubscribe()
      removePop()
    }
  }, [])

  return privacy
}

function Toast() {
  const { state } = useQuiz()
  const reduce = useReducedMotion()

  return (
    <AnimatePresence>
      {state.toast ? (
        <motion.div
          className="toast"
          data-visible="true"
          role="status"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.24, ease: DRAWER }}
        >
          {state.toast}
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

function QuizFlow() {
  const { state } = useQuiz()
  const variants = useScreenVariants()
  const prevScreen = useRef<string | null>(null)
  const direction = useRef(1)

  const screenKey = state.screen
  if (prevScreen.current !== screenKey) {
    const prev = prevScreen.current
    if (prev !== null) {
      const from = SCREEN_ORDER[prev] ?? 0
      const to = SCREEN_ORDER[screenKey] ?? 0
      direction.current = to >= from ? 1 : -1
    }
    prevScreen.current = screenKey
  }

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screenKey])

  return (
    <>
      <div className="app">
        <AnimatePresence initial={false} mode="popLayout" custom={direction.current}>
          <motion.div
            key={screenKey}
            className="screen-host"
            custom={direction.current}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
          >
            {screenKey === 'invite' ? <Invitation /> : null}
            {screenKey === 'name' ? <Name /> : null}
            {screenKey === 'gateway' ? <Gateway /> : null}
            {screenKey === 'quiz' ? <Quiz /> : null}
            {screenKey === 'results' ? <Results /> : null}
            {screenKey === 'missed' ? <Missed /> : null}
          </motion.div>
        </AnimatePresence>
      </div>
      <Toast />
    </>
  )
}

export function App() {
  const privacy = usePrivacyRoute()
  const variants = useScreenVariants()

  return (
    <QuizProvider>
      <AnimatePresence initial={false} mode="popLayout">
        {privacy ? (
          <motion.div
            key="privacy"
            className="screen-host"
            custom={1}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
          >
            <Privacy />
          </motion.div>
        ) : (
          <motion.div
            key="flow"
            className="screen-host"
            custom={-1}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
          >
            <QuizFlow />
          </motion.div>
        )}
      </AnimatePresence>
    </QuizProvider>
  )
}
