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

const rows: Array<[string, number]> = [
  ['Adel', 96],
  ['Quiz Khalifa', 93],
  ['Confetti', 90],
  ['DefinitelyNotAdel', 88],
  ['Vladick', 86],
  ['Vladick', 84],
  ['Vladick', 80],
  ['Vladick', 79],
  ['Vladick', 78],
  ['Vladick', 77],
  ['Vladick', 76],
  ['Vladick', 75],
  ['Vladick', 74],
  ['Vladick', 72],
  ['Anonymous', 71],
  ['Anonymous', 68],
  ['asdf', 66],
  ['asdf', 64],
  ['Confetti', 62],
  ['Confetti', 61],
  ['DefinitelyNotAdel', 60],
  ['DefinitelyNotAdel', 58],
  ['Quiz Khalifa', 56],
  ['Anonymous', 53],
  ['asdf', 50],
]

export const MOCK_LEADERBOARD: LeaderboardEntry[] = rows.map(([name, percent], i) => ({
  name,
  percent,
  score: 0,
  finishedAt: 1796041628756 - i * 60000,
}))

export function mockLeaderboard(percent: number, count: number): LeaderboardData {
  const rank = 1 + MOCK_LEADERBOARD.filter((entry) => entry.percent > percent).length
  return {
    entries: MOCK_LEADERBOARD,
    me: { rank, score: Math.round((percent / 100) * count), percent },
  }
}
