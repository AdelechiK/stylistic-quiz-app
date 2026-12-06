export const API_BASE = 'https://stylistic-quiz-api.adelzaripov.workers.dev/api/v1'

const REQUEST_TIMEOUT = 8000

export type ApiMode = 'mixed' | 'def' | 'ex' | 'custom'

export interface CustomSessionConfig {
  devices: string[]
  kinds: Array<'def' | 'ex'>
}

export interface ApiQuestion {
  id: number
  kind: 'def' | 'ex'
  prompt: string
  text: string
  options: string[]
}

export interface SessionResponse {
  sessionId: string
  mode: ApiMode
  count: number
  questions: ApiQuestion[]
}

export interface AnswerResponse {
  correct: boolean
  correctAnswer: string
  explanation: string
  answered: number
  count: number
  finished: boolean
  score?: number
  percent?: number
}

export interface LeaderboardResponse {
  entries: Array<{ name: string; score: number; percent: number; finishedAt: number }>
  me: { rank: number; score: number; percent: number } | null
}

export class ApiError extends Error {
  status: number
  code: string | null

  constructor(message: string, status: number, code: string | null = null) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    })
    const raw = await response.text()
    let data: unknown = null
    try {
      data = raw ? JSON.parse(raw) : null
    } catch {
      data = null
    }
    if (!response.ok) {
      const body = data as { error?: string; code?: string } | null
      throw new ApiError(body?.error ?? `HTTP ${response.status}`, response.status, body?.code ?? null)
    }
    return data as T
  } finally {
    clearTimeout(timer)
  }
}

export function createSession(
  name: string,
  mode: ApiMode,
  count: number,
  custom?: CustomSessionConfig,
): Promise<SessionResponse> {
  return request<SessionResponse>('/sessions', {
    method: 'POST',
    body: JSON.stringify({ name, mode, count, ...custom }),
  })
}

export function submitAnswer(
  sessionId: string,
  questionId: number,
  choice: string[],
): Promise<AnswerResponse> {
  return request<AnswerResponse>(`/sessions/${sessionId}/answers`, {
    method: 'POST',
    body: JSON.stringify({ questionId, choice }),
  })
}

export function fetchLeaderboard(mode: ApiMode, sessionId: string): Promise<LeaderboardResponse> {
  const params = new URLSearchParams({ mode, session: sessionId })
  return request<LeaderboardResponse>(`/leaderboard?${params.toString()}`)
}

export function isTransient(error: unknown): boolean {
  if (error instanceof ApiError) return error.status >= 500
  return true
}

export function isNameRejected(error: unknown): boolean {
  return error instanceof ApiError && error.status === 422 && error.code === 'name_rejected'
}
