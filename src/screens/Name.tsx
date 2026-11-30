import { useRef } from 'react'
import { ArrowLeft, Trophy } from 'lucide-react'
import { OniLogo } from '../components/OniLogo'
import { useQuiz } from '../state/QuizContext'
import { saveName } from '../lib/storage'

export function Name() {
  const { state, dispatch } = useQuiz()
  const inputRef = useRef<HTMLInputElement>(null)

  const value = state.name
  const trimmed = value.trim()
  const canSubmit = trimmed.length > 0 && !state.namePending

  const submit = () => {
    if (!canSubmit) {
      inputRef.current?.focus()
      return
    }
    saveName(trimmed)
    dispatch({ type: 'GO_GATEWAY' })
  }

  return (
    <div className="screen screen-name">
      <button type="button" className="back-link" onClick={() => dispatch({ type: 'GO_INVITE' })}>
        <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
        Back to invite
      </button>

      <div className="name-main">
        <p className="name-kicker t17">You're in!</p>
        <p className="name-sub t15">one last thing...</p>
      </div>

      <div className="name-logo">
        <OniLogo size={140} expression="interested" />
      </div>

      <h1 className="name-title t26">What should we call you?</h1>

      <div className="name-field">
        <label className="sr-only" htmlFor="player-name">
          Your name
        </label>
        <input
          id="player-name"
          ref={inputRef}
          className="name-input"
          type="text"
          maxLength={32}
          autoComplete="nickname"
          autoCapitalize="words"
          spellCheck={false}
          placeholder='Anything but "User"…'
          value={value}
          onChange={(event) => dispatch({ type: 'NAME_CHANGED', value: event.target.value })}
          onKeyDown={(event) => {
            if (event.key === 'Enter') submit()
          }}
          aria-invalid={Boolean(state.nameError)}
          aria-describedby={state.nameError ? 'name-error' : 'name-helper'}
        />
        {state.nameError ? (
          <p className="name-error" id="name-error" role="alert">
            {state.nameError}
          </p>
        ) : (
          <p className="name-helper" id="name-helper">
            Up to 32 characters
          </p>
        )}

        <button
          type="button"
          className={`btn btn-accent name-submit${canSubmit ? '' : ' is-inert'}`}
          onClick={submit}
          aria-disabled={!canSubmit}
        >
          Sounds like me
        </button>
      </div>

      <p className="name-joke">
        "Adel" is currently #1
        <br />
        on the{' '}
        <span className="joke-trophy" aria-hidden="true">
          <Trophy size={18} strokeWidth={2} />
        </span>
        <span className="joke-board">Leaderboard</span>. Fix that.
      </p>
    </div>
  )
}
