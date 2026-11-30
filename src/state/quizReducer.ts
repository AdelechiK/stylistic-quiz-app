import type { Mode } from '../data/questions'

export type Screen = 'invite' | 'name' | 'gateway' | 'quiz' | 'results' | 'missed'

export interface UIQuestion {
  id: number
  kind: 'def' | 'ex'
  prompt: string
  text: string
  options: string[]
}

export interface MissedItem {
  text: string
  answer: string
}

export interface LeaderboardState {
  entries: Array<{ name: string; score: number; percent: number; finishedAt: number }>
  me: { rank: number; score: number; percent: number } | null
  showAll: boolean
}

export interface QuizState {
  screen: Screen
  name: string
  mode: Mode
  count: number
  offline: boolean
  sessionId: string | null
  questions: UIQuestion[]
  index: number
  selected: number | null
  phase: 'idle' | 'selecting' | 'checked'
  correctIndex: number | null
  feedback: { correct: boolean; correctAnswer: string; explanation: string } | null
  score: number
  missed: MissedItem[]
  percent: number
  checking: boolean
  leaderboard: LeaderboardState | null
  nameError: string | null
  namePending: boolean
  toast: string | null
}

export const initialState: QuizState = {
  screen: 'invite',
  name: '',
  mode: 'mixed',
  count: 15,
  offline: false,
  sessionId: null,
  questions: [],
  index: 0,
  selected: null,
  phase: 'idle',
  correctIndex: null,
  feedback: null,
  score: 0,
  missed: [],
  percent: 0,
  checking: false,
  leaderboard: null,
  nameError: null,
  namePending: false,
  toast: null,
}

export type Action =
  | { type: 'GO_NAME' }
  | { type: 'GO_INVITE' }
  | { type: 'GO_GATEWAY' }
  | { type: 'NAME_CHANGED'; value: string }
  | { type: 'NAME_ERROR'; message: string | null }
  | { type: 'NAME_PENDING'; value: boolean }
  | { type: 'MODE_CHANGED'; mode: Mode }
  | { type: 'COUNT_CHANGED'; count: number }
  | {
      type: 'QUIZ_STARTED'
      sessionId: string | null
      offline: boolean
      questions: UIQuestion[]
    }
  | { type: 'OPTION_SELECTED'; index: number }
  | { type: 'SWITCH_OFFLINE' }
  | { type: 'CHECK_REQUESTED' }
  | {
      type: 'ANSWER_CHECKED'
      correct: boolean
      correctIndex: number | null
      correctAnswer: string
      explanation: string
    }
  | { type: 'NEXT' }
  | { type: 'FINISHED'; percent: number; score: number }
  | { type: 'LEADERBOARD_LOADED'; payload: LeaderboardState }
  | { type: 'SHOW_MORE' }
  | { type: 'GO_MISSED' }
  | { type: 'GO_RESULTS' }
  | { type: 'TRY_AGAIN' }
  | { type: 'TOAST'; message: string | null }
  | { type: 'RESET' }

export function quizReducer(state: QuizState, action: Action): QuizState {
  switch (action.type) {
    case 'GO_NAME':
      return { ...state, screen: 'name', nameError: null }
    case 'GO_INVITE':
      return { ...state, screen: 'invite' }
    case 'GO_GATEWAY':
      return { ...state, screen: 'gateway' }
    case 'NAME_CHANGED':
      return { ...state, name: action.value, nameError: null }
    case 'NAME_ERROR':
      return { ...state, nameError: action.message, namePending: false }
    case 'NAME_PENDING':
      return { ...state, namePending: action.value }
    case 'MODE_CHANGED':
      return { ...state, mode: action.mode }
    case 'COUNT_CHANGED':
      return { ...state, count: action.count }
    case 'QUIZ_STARTED':
      return {
        ...state,
        screen: 'quiz',
        offline: action.offline,
        sessionId: action.sessionId,
        questions: action.questions,
        index: 0,
        selected: null,
        phase: 'idle',
        correctIndex: null,
        feedback: null,
        score: 0,
        missed: [],
        percent: 0,
        checking: false,
        leaderboard: null,
        nameError: null,
        namePending: false,
      }
    case 'OPTION_SELECTED':
      if (state.phase === 'checked') return state
      return { ...state, selected: action.index, phase: 'selecting' }
    case 'SWITCH_OFFLINE':
      return { ...state, offline: true, sessionId: null }
    case 'CHECK_REQUESTED':
      if (state.phase !== 'selecting' || state.checking) return state
      return { ...state, checking: true }
    case 'ANSWER_CHECKED': {
      const current = state.questions[state.index]
      const missed =
        !action.correct && current
          ? [...state.missed, { text: current.text, answer: action.correctAnswer }]
          : state.missed
      return {
        ...state,
        checking: false,
        phase: 'checked',
        correctIndex: action.correctIndex,
        feedback: {
          correct: action.correct,
          correctAnswer: action.correctAnswer,
          explanation: action.explanation,
        },
        score: action.correct ? state.score + 1 : state.score,
        missed,
      }
    }
    case 'NEXT':
      return {
        ...state,
        index: state.index + 1,
        selected: null,
        phase: 'idle',
        correctIndex: null,
        feedback: null,
        checking: false,
      }
    case 'FINISHED':
      return {
        ...state,
        screen: 'results',
        percent: action.percent,
        score: action.score,
        checking: false,
      }
    case 'LEADERBOARD_LOADED':
      return { ...state, leaderboard: action.payload }
    case 'SHOW_MORE':
      if (!state.leaderboard) return state
      return { ...state, leaderboard: { ...state.leaderboard, showAll: true } }
    case 'GO_MISSED':
      return { ...state, screen: 'missed' }
    case 'GO_RESULTS':
      return { ...state, screen: 'results' }
    case 'TRY_AGAIN':
      return {
        ...state,
        screen: 'gateway',
        sessionId: null,
        questions: [],
        index: 0,
        selected: null,
        phase: 'idle',
        correctIndex: null,
        feedback: null,
        score: 0,
        missed: [],
        percent: 0,
        checking: false,
        leaderboard: null,
      }
    case 'TOAST':
      return { ...state, toast: action.message }
    case 'RESET':
      return { ...initialState, name: state.name }
    default:
      return state
  }
}
