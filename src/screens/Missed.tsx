import { ArrowLeft, RotateCcw } from 'lucide-react'
import { useQuiz } from '../state/QuizContext'

export function Missed() {
  const { state, dispatch } = useQuiz()
  const { missed } = state

  return (
    <div className="screen screen-missed">
      <button type="button" className="back-link" onClick={() => dispatch({ type: 'GO_RESULTS' })}>
        <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
        Back
      </button>

      <div className="missed-head">
        <h1 className="missed-title tnum">Worth another look</h1>
        <p className="missed-sub t15">
          {missed.length} questions got away. Catch them below.
        </p>
      </div>

      <div className="missed-list">
        {missed.map((item, i) => (
          <article key={`${i}-${item.answer}`} className="missed-card">
            <p className="missed-quote">"{item.text}"</p>
            <p className="missed-answer">
              <span className="missed-chip">{item.answer}</span>
            </p>
          </article>
        ))}
      </div>

      <div className="missed-actions">
        <button
          type="button"
          className="btn btn-accent"
          onClick={() => dispatch({ type: 'TRY_AGAIN' })}
        >
          <span className="btn-icon" aria-hidden="true">
            <RotateCcw size={20} strokeWidth={2} />
          </span>
          Try again
        </button>
      </div>
    </div>
  )
}
