import { useState } from 'react'
import { ChevronDown, ChevronRight, Eye, RotateCcw, Share, Trophy } from 'lucide-react'
import { Ring } from '../components/Ring'
import { LeaderboardRow, LeaderboardMeRow } from '../components/LeaderboardRow'
import { ShareSheet, type SharePayload } from '../components/ShareSheet'
import { useQuiz } from '../state/QuizContext'
import { appUrl, isNativeShareAvailable, quizShareText, resultShareText, share } from '../lib/share'

const VISIBLE_ROWS = 5

function verdict(percent: number): string {
  if (percent >= 100) return 'Flawless run.'
  if (percent >= 80) return 'Solid, not show-off.'
  if (percent >= 50) return 'Halfway charisma.'
  return 'Room to grow.'
}

export function Results() {
  const { state, dispatch, toast } = useQuiz()
  const { score, questions, percent, missed, leaderboard, name } = state
  const [sheet, setSheet] = useState<SharePayload | null>(null)

  const total = questions.length
  const board = leaderboard

  const openResultShare = () => {
    const payload: SharePayload = {
      title: 'Share Results',
      text: resultShareText(Math.round(percent)),
      url: appUrl(),
    }
    // Реальный шеринг: нативная отправка текста со ссылкой, без неё — шит.
    if (isNativeShareAvailable()) {
      void share(payload).catch(() => toast('Sharing is unavailable.'))
      return
    }
    setSheet(payload)
  }

  const openQuizShare = () =>
    setSheet({ title: 'Share Quiz', text: quizShareText(), url: appUrl() })

  const entries = board?.entries ?? []
  const visible = board?.showAll ? entries : entries.slice(0, VISIBLE_ROWS)
  const hidden = Math.max(0, entries.length - visible.length)
  const me = board?.me ?? null
  const meName = name.trim() || 'Anonymous'

  return (
    <div className="screen screen-results">
      <p className="results-greeting">Nice work, {meName}!</p>

      <div className="results-ring-wrap">
        <Ring score={score} total={total} percent={percent} />
      </div>

      <p className="results-verdict">
        {Math.round(percent)}%. {verdict(percent)}
      </p>

      <div className="results-share">
        <button type="button" className="link" onClick={openResultShare}>
          <Share size={20} strokeWidth={2} aria-hidden="true" />
          Share Results
        </button>
      </div>

      <button
        type="button"
        className="worth-row"
        onClick={() => dispatch({ type: 'GO_MISSED' })}
      >
        <span className="worth-eye" aria-hidden="true">
          <Eye size={24} strokeWidth={2} />
        </span>
        <span className="worth-label">Worth another look</span>
        <span className="worth-count tnum">{missed.length}</span>
        <span className="worth-chevron" aria-hidden="true">
          <ChevronRight size={22} strokeWidth={2.5} />
        </span>
      </button>

      <button
        type="button"
        className="btn btn-accent results-retry"
        onClick={() => dispatch({ type: 'TRY_AGAIN' })}
      >
        <span className="btn-icon" aria-hidden="true">
          <RotateCcw size={22} strokeWidth={2} />
        </span>
        Try again
      </button>

      <section
        className="lb-section"
        aria-label="Leaderboard"
        onContextMenu={(event) => event.preventDefault()}
        onCopy={(event) => event.preventDefault()}
      >
        <h2 className="lb-title">
          <Trophy size={20} strokeWidth={2} aria-hidden="true" />
          Leaderboard
        </h2>
        <p className="lb-sub">Ties are broken by dramatic timing.</p>

        {entries.length === 0 ? (
          <p className="lb-empty">This space intentionally left unbeaten.</p>
        ) : (
          <>
            <div className="lb-rows">
              {visible.map((entry, i) => (
                <LeaderboardRow
                  key={`${entry.name}-${entry.finishedAt}-${i}`}
                  rank={i + 1}
                  entry={entry}
                />
              ))}
            </div>

            {hidden > 0 ? (
              <button
                type="button"
                className="lb-more"
                onClick={() => dispatch({ type: 'SHOW_MORE' })}
              >
                <ChevronDown size={22} strokeWidth={2} aria-hidden="true" />
                Show {hidden} more
              </button>
            ) : null}

            {me ? <LeaderboardMeRow rank={me.rank} name={meName} percent={me.percent} /> : null}
          </>
        )}
      </section>

      <footer className="results-footer">
        <button type="button" className="link" onClick={openQuizShare}>
          <Share size={20} strokeWidth={2} aria-hidden="true" />
          Share Quiz
        </button>
      </footer>

      <ShareSheet
        open={sheet !== null}
        onClose={() => setSheet(null)}
        payload={
          sheet ?? { title: 'Share Quiz', text: quizShareText(), url: appUrl() }
        }
        onError={(message) => toast(message)}
      />
    </div>
  )
}
