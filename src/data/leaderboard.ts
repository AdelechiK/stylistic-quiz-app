export interface LeaderboardEntry {
  name: string
  score: number
  percent: number
  finishedAt: number
}

export interface LeaderboardMe {
  rank: number
  score: number
  percent: number
}

export interface LeaderboardData {
  entries: LeaderboardEntry[]
  me: LeaderboardMe | null
}

export const MOCK_LEADERBOARD: LeaderboardEntry[] = []

export function mockLeaderboard(percent: number, count: number): LeaderboardData {
  return {
    entries: [],
    me: { rank: 1, score: Math.round((percent / 100) * count), percent },
  }
}
