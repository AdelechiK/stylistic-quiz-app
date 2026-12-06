import { useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Cog,
  Quote,
  Shuffle,
  Share,
  type LucideIcon,
} from 'lucide-react'
import { MODE_META, MODE_ORDER } from '../data/modes'
import {
  DEVICE_OPTIONS,
  POOL_SIZES,
  customQuestionsForConfig,
  type Mode,
  type QuestionKind,
} from '../data/questions'
import { ShareSheet, type SharePayload } from '../components/ShareSheet'
import { useQuiz } from '../state/QuizContext'
import { appUrl, quizShareText } from '../lib/share'
import { saveMode } from '../lib/storage'

const ICONS: Record<Mode, LucideIcon> = {
  mixed: Shuffle,
  def: BookOpen,
  ex: Quote,
  custom: Cog,
}

const TYPE_OPTIONS: Array<{ kind: QuestionKind; label: string }> = [
  { kind: 'def', label: 'Definitions' },
  { kind: 'ex', label: 'Examples' },
]

export function Gateway() {
  const { state, dispatch, startQuiz, toast } = useQuiz()
  const [starting, setStarting] = useState(false)
  const [sheet, setSheet] = useState<SharePayload | null>(null)
  const isCustom = state.mode === 'custom'
  const customPool = isCustom
    ? customQuestionsForConfig(state.customDevices, state.customKinds)
    : null
  const max = customPool?.length ?? POOL_SIZES[state.mode]
  const count = max ? Math.min(state.count, max) : 0
  const fill = max > 1 ? ((count - 1) / (max - 1)) * 100 : 0
  const customReady =
    state.customDevices.length >= 2 && state.customKinds.length >= 1 && max > 0

  const openShare = () =>
    setSheet({ title: 'Share Quiz', text: quizShareText(), url: appUrl() })

  const selectMode = (mode: Mode) => {
    dispatch({ type: 'MODE_CHANGED', mode })
    if (mode !== 'custom') saveMode(mode)
    dispatch({ type: 'COUNT_CHANGED', count: Math.min(count || state.count, POOL_SIZES[mode]) })
  }

  const toggleDevice = (device: string) => {
    const devices = state.customDevices.includes(device)
      ? state.customDevices.filter((item) => item !== device)
      : [...state.customDevices, device]
    dispatch({ type: 'CUSTOM_DEVICES_CHANGED', devices })
  }

  const toggleKind = (kind: QuestionKind) => {
    const kinds = state.customKinds.includes(kind)
      ? state.customKinds.filter((item) => item !== kind)
      : [...state.customKinds, kind]
    dispatch({ type: 'CUSTOM_KINDS_CHANGED', kinds })
  }

  return (
    <div className={`screen screen-gateway${isCustom ? ' is-custom' : ''}`}>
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

      {isCustom ? (
        <section className="gw-custom" aria-label="Custom quiz settings">
          <div className="gw-custom-heading">
            <div>
              <p className="t15 gw-custom-title">Stylistic devices</p>
              <p className="gw-custom-hint">Choose at least two.</p>
            </div>
            <button
              type="button"
              className="gw-all-chip"
              onClick={() => dispatch({ type: 'CUSTOM_DEVICES_CHANGED', devices: DEVICE_OPTIONS })}
            >
              Select all
            </button>
          </div>

          <div className="gw-device-list">
            {DEVICE_OPTIONS.map((device, index) => (
              <label className="gw-check-row" key={device} htmlFor={`device-${index}`}>
                <input
                  id={`device-${index}`}
                  className="gw-checkbox"
                  type="checkbox"
                  checked={state.customDevices.includes(device)}
                  onChange={() => toggleDevice(device)}
                />
                <span>{device}</span>
              </label>
            ))}
          </div>

          <div className="gw-type-settings">
            <p className="t15 gw-custom-title">Question types</p>
            <div className="gw-type-options">
              {TYPE_OPTIONS.map(({ kind, label }) => (
                <label className="gw-check-row" key={kind}>
                  <input
                    className="gw-checkbox"
                    type="checkbox"
                    checked={state.customKinds.includes(kind)}
                    onChange={() => toggleKind(kind)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <p className="gw-custom-summary" aria-live="polite">
            {state.customDevices.length} devices · {max} available questions
          </p>
        </section>
      ) : null}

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
          max={Math.max(1, max)}
          step={1}
          value={Math.max(1, count)}
          disabled={max === 0}
          style={{ '--slider-fill': `${fill}%` } as React.CSSProperties}
          onChange={(event) =>
            dispatch({ type: 'COUNT_CHANGED', count: Number(event.target.value) })
          }
        />

        <div className="gw-count-actions">
          <button
            type="button"
            className="gw-all-chip"
            disabled={max === 0}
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
        disabled={state.namePending || starting || (isCustom && !customReady)}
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
