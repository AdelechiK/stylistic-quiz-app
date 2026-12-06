import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ArrowRight, Check, Flag, LogOut, Target, X } from 'lucide-react'
import { KindBadge } from '../components/KindBadge'
import { FeedbackPanel } from '../components/FeedbackPanel'
import { useQuiz } from '../state/QuizContext'

export function Quiz() {
  const { state, dispatch, checkAnswer, next } = useQuiz()
  const { questions, index, selected, phase, correctIndexes, feedback } = state
  const [confirmLeave, setConfirmLeave] = useState(false)
  const layerRef = useRef<HTMLDivElement>(null)
  const question = questions[index]

  useEffect(() => {
    if (!confirmLeave) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setConfirmLeave(false)
        return
      }
      if (event.key !== 'Tab' || !layerRef.current) return
      // Focus trap: Tab не должен уходить в закрытый фон.
      const focusable = layerRef.current.querySelectorAll<HTMLElement>('button')
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      opener?.focus()
    }
  }, [confirmLeave])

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
  const requiredSelections = question.answers.length > 1 ? 2 : 1
  const progress = ((index + (phase === 'checked' ? 1 : 0)) / questions.length) * 100

  const rowState = (rowIndex: number) => {
    const isSelected = selected.includes(rowIndex)
    if (phase !== 'checked') return isSelected ? ' is-selected' : ''
    if (correctIndexes.includes(rowIndex)) return ' is-correct'
    if (isSelected) return ' is-wrong'
    return ''
  }

  return (
    <div className={`screen screen-quiz${phase === 'checked' ? ' is-checked' : ''}`}>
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
          onClick={() => setConfirmLeave(true)}
        >
          <LogOut size={22} strokeWidth={2} />
        </button>
      </div>

      <div
        className="quiz-body"
        key={index}
        onContextMenu={(event) => event.preventDefault()}
        onCopy={(event) => event.preventDefault()}
      >
        <div className="quiz-badge">
          <KindBadge kind={question.kind} />
        </div>

        <p className="quiz-prompt t15">{question.prompt}</p>
        <p className="quiz-quote">{question.text}</p>

        {question.answers.length > 1 && phase !== 'checked' ? (
          <p className="quiz-multi-note" role="note">
            Select two or more answer options
          </p>
        ) : null}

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
                aria-pressed={selected.includes(rowIndex)}
              >
                <span className="option-num tnum">{rowIndex + 1}</span>
                <span className="option-label">{option}</span>
                {phase === 'checked' && correctIndexes.includes(rowIndex) ? (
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
            {last ? (
              <span className="btn-icon" aria-hidden="true">
                <Flag size={20} strokeWidth={2} />
              </span>
            ) : (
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
            disabled={phase !== 'selecting' || selected.length < requiredSelections}
          >
            Check
            <span className="btn-icon" aria-hidden="true">
              <ArrowRight size={20} strokeWidth={2} />
            </span>
          </button>
        )}
      </div>

      {confirmLeave
        ? createPortal(
            <div
              ref={layerRef}
              className="confirm-layer"
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-leave-title"
            >
              <button
                type="button"
                className="confirm-backdrop"
                aria-label="Stay in the quiz"
                onClick={() => setConfirmLeave(false)}
              />
              <div className="confirm-card">
                <p className="confirm-title" id="confirm-leave-title">
                  Leave the quiz?
                </p>
                <p className="confirm-text">
                  This run is not saved. You'll start over from the gateway.
                </p>
                <div className="confirm-actions">
                  <button
                    type="button"
                    className="confirm-btn"
                    onClick={() => setConfirmLeave(false)}
                    autoFocus
                  >
                    Keep playing
                  </button>
                  <button
                    type="button"
                    className="confirm-btn confirm-btn-danger"
                    onClick={() => {
                      setConfirmLeave(false)
                      dispatch({ type: 'GO_GATEWAY' })
                    }}
                  >
                    Leave
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
