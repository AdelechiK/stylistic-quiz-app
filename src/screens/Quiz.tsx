import { ArrowLeft, ArrowRight, Check, LogOut, Target, X } from 'lucide-react'
import { KindBadge } from '../components/KindBadge'
import { FeedbackPanel } from '../components/FeedbackPanel'
import { useQuiz } from '../state/QuizContext'

export function Quiz() {
  const { state, dispatch, checkAnswer, next } = useQuiz()
  const { questions, index, selected, phase, correctIndex, feedback } = state
  const question = questions[index]

  if (!question) {
    return (
      <div className="screen screen-quiz">
        <button type="button" className="back-link" onClick={() => dispatch({ type: 'GO_GATEWAY' })}>
          <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          Back
        </button>
      </div>
    )
  }

  const last = index === questions.length - 1
  const progress = ((index + (phase === 'checked' ? 1 : 0)) / questions.length) * 100

  const rowState = (rowIndex: number) => {
    if (phase !== 'checked') return rowIndex === selected ? ' is-selected' : ''
    if (correctIndex === null) return rowIndex === selected ? ' is-selected' : ''
    if (rowIndex === correctIndex) return ' is-correct'
    if (rowIndex === selected) return ' is-wrong'
    return ''
  }

  return (
    <div className="screen screen-quiz">
      <div className="quiz-progress" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>

      <div className="quiz-head">
        <p className="quiz-question tnum">
          Question {index + 1} / {questions.length}
        </p>
        <span className="quiz-score">
          <Target size={22} strokeWidth={2} aria-hidden="true" />
          {state.score}
        </span>
        <button
          type="button"
          className="quiz-exit"
          aria-label="Leave the quiz"
          onClick={() => dispatch({ type: 'GO_GATEWAY' })}
        >
          <LogOut size={22} strokeWidth={2} />
        </button>
      </div>

      <div className="quiz-body" key={index}>
        <div className="quiz-badge">
          <KindBadge kind={question.kind} />
        </div>

        <p className="quiz-prompt t15">{question.prompt}</p>
        <p className="quiz-quote">{question.text}</p>

        <div className="quiz-options" role="group" aria-label="Answer options">
          {question.options.map((option, rowIndex) => {
            const rowClass = rowState(rowIndex)
            return (
              <button
                type="button"
                key={option}
                className={`option${rowClass}`}
                onClick={() => dispatch({ type: 'OPTION_SELECTED', index: rowIndex })}
                disabled={phase === 'checked'}
                aria-pressed={rowIndex === selected}
              >
                <span className="option-num tnum">{rowIndex + 1}</span>
                <span className="option-label">{option}</span>
                {phase === 'checked' && feedback?.correct && rowIndex === correctIndex ? (
                  <span className="option-mark" aria-hidden="true">
                    <Check size={22} strokeWidth={2.5} />
                  </span>
                ) : null}
                {phase === 'checked' && rowClass === ' is-wrong' ? (
                  <span className="option-mark" aria-hidden="true">
                    <X size={22} strokeWidth={2.5} />
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>

        {phase === 'checked' && feedback ? <FeedbackPanel feedback={feedback} /> : null}
      </div>

      <div className="quiz-actions">
        {phase === 'checked' ? (
          <button type="button" className="btn btn-accent" onClick={() => void next()}>
            {last ? 'Finish' : 'Next'}
            {last ? null : (
              <span className="btn-icon" aria-hidden="true">
                <ArrowRight size={20} strokeWidth={2} />
              </span>
            )}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => void checkAnswer()}
            disabled={phase !== 'selecting' || state.checking}
          >
            Check
            <span className="btn-icon" aria-hidden="true">
              <ArrowRight size={20} strokeWidth={2} />
            </span>
          </button>
        )}
      </div>
    </div>
  )
}
