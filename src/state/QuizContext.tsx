import { createContext, useContext, useReducer, useRef, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import {
  initialState,
  quizReducer,
  type Action,
  type LeaderboardState,
  type QuizState,
  type UIQuestion,
} from './quizReducer'
import {
  createSession,
  submitAnswer,
  fetchLeaderboard,
  isNameRejected,
  isTransient,
} from '../api/client'
import { QUESTIONS_BY_ID, POOL_SIZES, questionsForMode } from '../data/questions'
import { mockLeaderboard } from '../data/leaderboard'
import { loadSettings, saveCount, saveMode, saveName } from '../lib/storage'

export const NAME_REJECTED = 'This name is not allowed. Try another one.'

interface QuizContextValue {
  state: QuizState
  dispatch: (action: Action) => void
  startQuiz: () => Promise<void>
  checkAnswer: () => Promise<void>
  next: () => Promise<void>
  toast: (message: string) => void
}

const QuizContext = createContext<QuizContextValue | null>(null)

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function localQuestions(mode: QuizState['mode'], count: number): UIQuestion[] {
  const pool = questionsForMode(mode)
  const picked = shuffle(pool).slice(0, Math.min(count, pool.length))
  return picked.map((q) => ({
    id: q.id,
    kind: q.kind,
    prompt: q.prompt,
    text: q.text,
    options: shuffle(q.options),
  }))
}

function localVerdict(question: UIQuestion, choice: string) {
  const source = QUESTIONS_BY_ID.get(question.id)
  const correctAnswer = source?.answer ?? ''
  const explanation = source?.explain ?? ''
  return { correct: choice === correctAnswer, correctAnswer, explanation }
}

function toUIQuestions(
  questions: Array<{
    id: number
    kind: 'def' | 'ex'
    prompt: string
    text: string
    options: string[]
  }>,
): UIQuestion[] {
  return questions.map((q) => ({
    id: q.id,
    kind: q.kind,
    prompt: q.prompt,
    text: q.text,
    options: q.options,
  }))
}

const SCREEN_ACTIONS = new Set<Action['type']>([
  'GO_NAME',
  'GO_INVITE',
  'GO_GATEWAY',
  'QUIZ_STARTED',
  'FINISHED',
  'GO_MISSED',
  'GO_RESULTS',
  'TRY_AGAIN',
])

function smoothScreenChange(run: () => void) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const start = (document as Document & { startViewTransition?: (cb: () => void) => unknown })
    .startViewTransition
  if (!start || reduce) {
    run()
    return
  }
  const root = document.documentElement
  root.classList.add('vt-running')
  const done = () => root.classList.remove('vt-running')
  const transition = start.call(document, () => flushSync(run)) as
    | { finished?: Promise<void>; skipTransition?: () => void }
    | undefined
  if (transition?.finished) {
    transition.finished.then(done, done)
  } else {
    done()
  }
}

export function QuizProvider({ children }: { children: ReactNode }) {
  const [rawState, rawDispatch] = useReducer(quizReducer, undefined, () => {
    const settings = loadSettings()
    return {
      ...initialState,
      name: settings.name,
      mode: settings.mode,
      count: Math.max(1, Math.min(settings.count, POOL_SIZES[settings.mode])),
    }
  })
  const retried = useRef(false)
  const toastTimer = useRef<number | null>(null)
  const apiDegraded = useRef(false)
  const pendingAnswer = useRef<Promise<void> | null>(null)

  const state = rawState
  const dispatch = (action: Action) => {
    if (SCREEN_ACTIONS.has(action.type)) {
      smoothScreenChange(() => rawDispatch(action))
    } else {
      rawDispatch(action)
    }
  }

  const toast = (message: string) => {
    dispatch({ type: 'TOAST', message })
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => dispatch({ type: 'TOAST', message: null }), 3000)
  }

  const startQuiz = async () => {
    const mode = state.mode
    const count = Math.max(1, Math.min(state.count, POOL_SIZES[mode]))
    const name = (state.name || loadSettings().name || '').trim() || 'Anonymous'
    saveName(name)
    saveMode(mode)
    saveCount(count)

    let offline = false
    let sessionId: string | null = null
    let questions: UIQuestion[] = []

    dispatch({ type: 'NAME_PENDING', value: true })
    try {
      const response = await createSession(name, mode, count)
      sessionId = response.sessionId
      questions = toUIQuestions(response.questions)
    } catch (error) {
      if (isNameRejected(error)) {
        dispatch({ type: 'GO_NAME' })
        dispatch({ type: 'NAME_ERROR', message: NAME_REJECTED })
        return
      }
      offline = true
    }

    if (offline) questions = localQuestions(mode, count)
    retried.current = false
    dispatch({ type: 'QUIZ_STARTED', sessionId, offline, questions })
  }

  const gradeLocally = (question: UIQuestion, selected: number) => {
    const choice = question.options[selected]
    const verdict = localVerdict(question, choice)
    const correctIndex = question.options.indexOf(verdict.correctAnswer)
    dispatch({
      type: 'ANSWER_CHECKED',
      correct: verdict.correct,
      correctIndex: correctIndex >= 0 ? correctIndex : null,
      correctAnswer: verdict.correctAnswer,
      explanation: verdict.explanation,
    })
  }

  const checkAnswer = async () => {
    const { phase, selected, questions, index, sessionId } = state
    if (phase !== 'selecting' || selected === null) return
    const question = questions[index]
    if (!question) return

    // Оптимистичный грейд: банк локальный, вердикт известен без сервера.
    gradeLocally(question, selected)

    if (!sessionId || apiDegraded.current) return

    const submit = (async () => {
      try {
        await submitAnswer(sessionId, question.id, question.options[selected])
      } catch (error) {
        if (!isTransient(error) || retried.current) {
          apiDegraded.current = true
          dispatch({ type: 'SWITCH_OFFLINE' })
          return
        }
        retried.current = true
        try {
          await submitAnswer(sessionId, question.id, question.options[selected])
        } catch {
          apiDegraded.current = true
          dispatch({ type: 'SWITCH_OFFLINE' })
        }
      }
    })()
    pendingAnswer.current = submit
  }

  const next = async () => {
    const { index, questions, score, sessionId } = state
    if (index < questions.length - 1) {
      dispatch({ type: 'NEXT' })
      return
    }
    const percent = questions.length ? Math.round((score / questions.length) * 1000) / 10 : 0
    dispatch({ type: 'FINISHED', percent, score })

    if (!sessionId) {
      const board: LeaderboardState = {
        ...mockLeaderboard(percent, questions.length),
        showAll: false,
      }
      dispatch({ type: 'LEADERBOARD_LOADED', payload: board })
      return
    }

    // Последний ответ мог ещё лететь фоном — даём ему ограниченное время,
    // чтобы сервер успел пометить сессию finished до запроса лидерборда.
    if (pendingAnswer.current) {
      await Promise.race([
        pendingAnswer.current,
        new Promise<void>((resolve) => setTimeout(resolve, 1500)),
      ])
    }

    try {
      const payload = await fetchLeaderboard(state.mode, sessionId)
      dispatch({ type: 'LEADERBOARD_LOADED', payload: { ...payload, showAll: false } })
    } catch {
      const board: LeaderboardState = {
        ...mockLeaderboard(percent, questions.length),
        showAll: false,
      }
      dispatch({ type: 'LEADERBOARD_LOADED', payload: board })
    }
  }

  return (
    <QuizContext.Provider value={{ state, dispatch, startQuiz, checkAnswer, next, toast }}>
      {children}
    </QuizContext.Provider>
  )
}

export function useQuiz() {
  const value = useContext(QuizContext)
  if (!value) throw new Error('QuizProvider is missing')
  return value
}
