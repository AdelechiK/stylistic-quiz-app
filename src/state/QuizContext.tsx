import { createContext, useContext, useReducer, useRef, type ReactNode } from 'react'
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
import {
  QUESTIONS_BY_ID,
  POOL_SIZES,
  customQuestionsForConfig,
  questionAnswers,
  questionsForMode,
} from '../data/questions'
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

function localQuestions(
  mode: QuizState['mode'],
  count: number,
  customDevices: string[],
  customKinds: QuizState['customKinds'],
): UIQuestion[] {
  const pool = mode === 'custom'
    ? customQuestionsForConfig(customDevices, customKinds)
    : questionsForMode(mode)
  const picked = shuffle(pool).slice(0, Math.min(count, pool.length))
  return picked.map((q) => {
    const answers = questionAnswers(q)
    const options = [...answers, ...q.options.filter((option) => !answers.includes(option))].slice(0, 4)
    return {
      id: q.id,
      kind: q.kind,
      prompt: q.prompt,
      text: q.text,
      options: shuffle(options),
      answers,
    }
  })
}

function localVerdict(question: UIQuestion, selected: number[]) {
  const selectedAnswers = selected.map((index) => question.options[index]).sort()
  const correctAnswers = [...question.answers].sort()
  const correct =
    selectedAnswers.length === correctAnswers.length &&
    selectedAnswers.every((answer, index) => answer === correctAnswers[index])
  const source = QUESTIONS_BY_ID.get(question.id)
  const correctAnswer = question.answers.join(' / ')
  const explanation = source?.explain ?? ''
  const correctIndexes = question.answers
    .map((answer) => question.options.indexOf(answer))
    .filter((index) => index >= 0)
  return { correct, correctIndexes, correctAnswer, explanation }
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
  return questions.map((q) => {
    const source = QUESTIONS_BY_ID.get(q.id)
    const answers = source ? questionAnswers(source) : []
    const options = [...answers, ...q.options.filter((option) => !answers.includes(option))].slice(0, 4)
    return {
      id: q.id,
      kind: q.kind,
      prompt: q.prompt,
      text: q.text,
      options,
      answers,
    }
  })
}

export function QuizProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(quizReducer, undefined, () => {
    const settings = loadSettings()
    return {
      ...initialState,
      name: settings.name,
      mode: settings.mode,
      count: Math.max(1, Math.min(settings.count, POOL_SIZES[settings.mode])),
    }
  })
  const toastTimer = useRef<number | null>(null)
  const apiDegraded = useRef(false)
  const pendingAnswer = useRef<Promise<void> | null>(null)

  const toast = (message: string) => {
    dispatch({ type: 'TOAST', message })
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => dispatch({ type: 'TOAST', message: null }), 3000)
  }

  const startQuiz = async () => {
    apiDegraded.current = false
    pendingAnswer.current = null
    const mode = state.mode
    const customPool = mode === 'custom'
      ? customQuestionsForConfig(state.customDevices, state.customKinds)
      : null
    const max = customPool?.length ?? POOL_SIZES[mode]
    const count = Math.max(1, Math.min(state.count, max || 1))
    const name = (state.name || loadSettings().name || '').trim() || 'Anonymous'
    saveName(name)
    if (mode !== 'custom') saveMode(mode)
    saveCount(count)

    let offline = false
    let sessionId: string | null = null
    let questions: UIQuestion[] = []

    dispatch({ type: 'NAME_PENDING', value: true })
    try {
      const response = await createSession(
        name,
        mode,
        count,
        mode === 'custom'
          ? { devices: state.customDevices, kinds: state.customKinds }
          : undefined,
      )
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

    if (offline) {
      questions = localQuestions(mode, count, state.customDevices, state.customKinds)
    }
    pendingAnswer.current = null
    dispatch({ type: 'QUIZ_STARTED', sessionId, offline, questions })
  }

  const gradeLocally = (question: UIQuestion, selected: number[]) => {
    const verdict = localVerdict(question, selected)
    dispatch({
      type: 'ANSWER_CHECKED',
      correct: verdict.correct,
      correctIndexes: verdict.correctIndexes,
      correctAnswer: verdict.correctAnswer,
      explanation: verdict.explanation,
    })
    return verdict
  }

  const checkAnswer = async () => {
    const { phase, selected, questions, index, sessionId } = state
    if (phase !== 'selecting' || selected.length === 0) return
    const question = questions[index]
    if (!question) return

    // Оптимистичный грейд: банк локальный, вердикт известен без сервера.
    gradeLocally(question, selected)

    if (!sessionId || apiDegraded.current) return

    const submittedChoices = selected.map((choiceIndex) => question.options[choiceIndex])

    // Ретрай — на каждый ответ: один transient-сбой не должен ломать всю сессию.
    const previous = pendingAnswer.current ?? Promise.resolve()
    const submit = previous.then(async () => {
      if (apiDegraded.current) return
      try {
        await submitAnswer(sessionId, question.id, submittedChoices)
      } catch (error) {
        if (!isTransient(error)) {
          apiDegraded.current = true
          dispatch({ type: 'SWITCH_OFFLINE' })
          return
        }
        try {
          await submitAnswer(sessionId, question.id, submittedChoices)
        } catch {
          apiDegraded.current = true
          dispatch({ type: 'SWITCH_OFFLINE' })
        }
      }
    })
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

    // Ответы сохраняются строго по порядку; дождаться всей очереди нужно,
    // чтобы сервер завершил сессию до запроса позиции в рейтинге.
    if (pendingAnswer.current) await pendingAnswer.current
    if (apiDegraded.current) {
      const board: LeaderboardState = {
        ...mockLeaderboard(percent, questions.length),
        showAll: false,
      }
      dispatch({ type: 'LEADERBOARD_LOADED', payload: board })
      return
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
