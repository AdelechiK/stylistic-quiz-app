import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, type Transition, type Variants } from 'motion/react'
import { QuizProvider, useQuiz } from './state/QuizContext'
import { Invitation } from './screens/Invitation'
import { Name } from './screens/Name'
import { Gateway } from './screens/Gateway'
import { Quiz } from './screens/Quiz'
import { Results } from './screens/Results'
import { Missed } from './screens/Missed'
import { Privacy } from './screens/Privacy'
import { initLocationListener, isPrivacyPath, subscribeLocation } from './lib/navigation'

// Переходы экранов — короткий fade-out/fade-in без трансформаций: новый
// экран проявляется поверх уходящего, уходящий гаснет под ним.
const DRAWER = [0.32, 0.72, 0, 1] as const
const TOAST_SPRING: Transition = { type: 'spring', stiffness: 520, damping: 38, mass: 0.8 }

function useScreenVariants() {
  const reduce = useReducedMotion()

  const fade: Variants = {
    enter: {
      opacity: 0,
      zIndex: 1,
      transition: { duration: reduce ? 0.12 : 0.28, ease: DRAWER },
    },
    center: { opacity: 1, zIndex: 1 },
    exit: {
      opacity: 0,
      zIndex: 0,
      transition: { duration: reduce ? 0.12 : 0.28, ease: DRAWER },
    },
  }

  return fade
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

// Экран-щит: скриншоты в вебе не блокируются, поэтому при уходе со вкладки
// (сворачивание, переключение приложения) контент закрывается — multitask-обзор
// и превью записей снимают уже закрытый кадр. Показ мгновенный, без анимации:
// кадр в обзор попадает раньше, чем успела бы отыграть transition.
function ScreenShield() {
  const [covered, setCovered] = useState(() => document.hidden)

  useEffect(() => {
    const onVisibility = () => setCovered(document.hidden)
    const onBlur = () => setCovered(true)
    const onFocus = () => setCovered(false)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', onBlur)
    window.addEventListener('focus', onFocus)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  return <div className="pscreen" data-visible={covered ? 'true' : 'false'} aria-hidden="true" />
}

function Toast() {
  const { state } = useQuiz()
  const reduce = useReducedMotion()

  return (
    <AnimatePresence>
      {state.toast ? (
        <motion.div
          className="toast"
          role="status"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
          transition={reduce ? { duration: 0 } : TOAST_SPRING}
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
  const screenKey = state.screen

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screenKey])

  return (
    <>
      <div className="app">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={screenKey}
            className="screen-host"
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
      <ScreenShield />
      <AnimatePresence initial={false} mode="popLayout">
        {privacy ? (
          <motion.div
            key="privacy"
            className="screen-host"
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
