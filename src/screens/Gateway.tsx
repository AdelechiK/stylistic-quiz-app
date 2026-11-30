import { useState } from 'react'
import { ArrowRight, BookOpen, Quote, Shuffle, Share } from 'lucide-react'
import { MODE_META, MODE_ORDER } from '../data/modes'
import { POOL_SIZES } from '../data/questions'
import { ShareSheet, type SharePayload } from '../components/ShareSheet'
import { useQuiz } from '../state/QuizContext'
import { appUrl, quizShareText } from '../lib/share'
import { saveMode } from '../lib/storage'

const ICONS = { mixed: Shuffle, def: BookOpen, ex: Quote }

export function Gateway() {
  const { state, dispatch, startQuiz, toast } = useQuiz()
  const [starting, setStarting] = useState(false)
  const [sheet, setSheet] = useState<SharePayload | null>(null)
  const max = POOL_SIZES[state.mode]
  const count = Math.min(state.count, max)
  const fill = max > 1 ? ((count - 1) / (max - 1)) * 100 : 0

  const openShare = () =>
    setSheet({ title: 'Share Quiz', text: quizShareText(), url: appUrl() })

  const selectMode = (mode: typeof MODE_ORDER[number]) => {
    dispatch({ type: 'MODE_CHANGED', mode })
    saveMode(mode)
    dispatch({ type: 'COUNT_CHANGED', count: Math.min(count, POOL_SIZES[mode]) })
  }

  return (
    <div className="screen screen-gateway">
      <h1 className="t26 gw-title">Stylistic Devices Quiz</h1>
      <p className="t15 gw-subtitle">226 questions on 38 devices</p>

      <p className="t20 gw-greeting">Hi, {state.name.trim() || 'Anonymous'}!</p>

      <p className="t15 gw-label">What do you want to practise?</p>
      <div className="gw-modes">
        {MODE_ORDER.map((mode) => {
          const meta = MODE_META[mode]
          const Icon = ICONS[mode]
          const selected = state.mode === mode
          return (
            <button
              type="button"
              key={mode}
              className={`mode-row${selected ? ' is-selected' : ''}`}
              style={{ '--mode-color': meta.color } as React.CSSProperties}
              onClick={() => selectMode(mode)}
              aria-pressed={selected}
            >
              <span className="mode-icon" aria-hidden="true">
                <Icon size={24} strokeWidth={2} />
              </span>
              <span className="mode-text">
                <span className="mode-name">{meta.label}</span>
                <span className="mode-sub">{meta.subtitle}</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="gw-count">
        <p className="t15 gw-count-title">How many questions?</p>
        <p className="t15 gw-count-joke">Yes, you can pick exactly 67</p>
        <output className="gw-count-value tnum" htmlFor="quiz-count">
          {count}
        </output>

        <label className="sr-only" htmlFor="quiz-count">
          Number of questions
        </label>
        <input
          id="quiz-count"
          className="gw-slider"
          type="range"
          min={1}
          max={max}
          step={1}
          value={count}
          style={{ '--slider-fill': `${fill}%` } as React.CSSProperties}
          onChange={(event) =>
            dispatch({ type: 'COUNT_CHANGED', count: Number(event.target.value) })
          }
        />

        <div className="gw-count-actions">
          <button
            type="button"
            className="gw-all-chip"
            onClick={() => dispatch({ type: 'COUNT_CHANGED', count: max })}
          >
            All {max}
          </button>
        </div>
      </div>

      <button
        type="button"
        className={`btn btn-accent gw-start${starting ? ' is-loading' : ''}`}
        onClick={() => {
          setStarting(true)
          void startQuiz()
        }}
        disabled={state.namePending || starting}
      >
        Start Quiz
        <span className="btn-icon" aria-hidden="true">
          <ArrowRight size={20} strokeWidth={2} />
        </span>
      </button>

      <footer className="gw-footer">
        <button type="button" className="link" onClick={openShare}>
          <Share size={18} strokeWidth={2} aria-hidden="true" />
          Share Quiz
        </button>
      </footer>

      <ShareSheet
        open={sheet !== null}
        onClose={() => setSheet(null)}
        payload={sheet ?? { title: 'Share Quiz', text: quizShareText(), url: appUrl() }}
        onError={(message) => toast(message)}
      />
    </div>
  )
}
