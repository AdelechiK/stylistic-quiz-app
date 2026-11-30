import { Trophy } from 'lucide-react'
import type { LeaderboardEntry } from '../data/leaderboard'

export function LeaderboardRow({ rank, entry }: { rank: number; entry: LeaderboardEntry }) {
  const medal = rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : 'plain'
  return (
    <div className={`lb-row ${medal}`}>
      <span className="lb-rank tnum">#{rank}</span>
      <span className="lb-medal" aria-hidden="true">
        {rank <= 3 ? <Trophy size={20} strokeWidth={2} /> : null}
      </span>
      <span className="lb-name">{entry.name}</span>
      <span className="lb-percent tnum">{Math.round(entry.percent)}%</span>
    </div>
  )
}

export function LeaderboardMeRow({
  rank,
  name,
  percent,
}: {
  rank: number
  name: string
  percent: number
}) {
  return (
    <div className="lb-row lb-me">
      <span className="lb-rank tnum">#{rank}</span>
      <span className="lb-me-name">
        {name} <span className="lb-you">(You)</span>
      </span>
      <span className="lb-percent tnum">{Math.round(percent)}%</span>
    </div>
  )
}
