import type { QuizState } from '../state/quizReducer'

export function FeedbackPanel({ feedback }: { feedback: NonNullable<QuizState['feedback']> }) {
  return (
    <div className={`feedback card ${feedback.correct ? 'is-correct' : 'is-wrong'}`} role="status">
      {feedback.correct ? (
        <p className="feedback-title t17">Correct.</p>
      ) : (
        <>
          <p className="feedback-title t17">Not quite.</p>
          <p className="feedback-answer t17">Correct answer: {feedback.correctAnswer}</p>
        </>
      )}
      <p className="feedback-text t15 dim">{feedback.explanation}</p>
    </div>
  )
}
