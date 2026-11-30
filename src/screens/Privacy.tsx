import { ArrowLeft, ChevronUp } from 'lucide-react'
import { closePrivacy } from '../lib/navigation'

export function Privacy() {
  return (
    <div className="screen screen-privacy">
      <button type="button" className="back-link" onClick={() => closePrivacy()}>
        <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
        Back to invite
      </button>

      <h1 className="privacy-title">Oni's Privacy Policy</h1>

      <div className="privacy-body">
        <p>
          <strong>Last updated: November 30, 2026</strong>
        </p>
        <p>
          Short version: we collect almost nothing, we store it briefly, and we never sell it. The
          long version is below — it's genuinely short.
        </p>

        <h2>1. What we collect</h2>
        <p>When you take a quiz delivered through Oni, we store:</p>
        <ul>
          <li>
            <strong>The name you type in.</strong> It appears on the results screen and the
            leaderboard. That's its only job.
          </li>
          <li>
            <strong>Your quiz answers and score.</strong> So you can see your results, review missed
            questions, and appear on the leaderboard with an honest number.
          </li>
          <li>
            <strong>Basic technical data</strong> (device type, app version) to keep things running
            and fix crashes.
          </li>
        </ul>
        <p>
          We do not collect emails, phone numbers, contacts, location, or anything else. We don't
          ask, because we don't need it.
        </p>

        <h2>2. What we do with it</h2>
        <ul>
          <li>
            Your name and score are shown to the person who invited you (for example, "Adel") and to
            other participants on the leaderboard.
          </li>
          <li>Your answers may be used to show you which questions you missed.</li>
          <li>
            Aggregated, anonymous statistics (like "226 questions were answered this week") may be
            used to improve the quiz.
          </li>
        </ul>
        <p>
          We do not sell, rent, or trade your data. There is no "partners' offers" checkbox because
          there are no offers.
        </p>

        <h2>3. How long we keep it</h2>
        <p>
          Quiz results and leaderboard entries are kept until the quiz host deletes the quiz or you
          ask us to remove your data. Nothing is kept longer than the quiz itself needs.
        </p>

        <h2>4. Your rights</h2>
        <p>
          You can ask us to delete your name, score, and leaderboard entry at any time — message{' '}
          <strong>Oni on Telegram</strong> and it will be done. No forms, no 30-day waiting periods,
          no "are you sure" loops.
        </p>

        <h2>5. Third parties</h2>
        <p>
          We use Telegram only as a support channel — if you message us there, Telegram's own privacy
          policy applies to that conversation. Nothing from your quiz results is sent there unless
          you tap "Share Results" yourself.
        </p>

        <h2>6. Children</h2>
        <p>
          The quizzes are study tools and are safe for school use. We knowingly collect no personal
          data beyond a self-chosen nickname.
        </p>

        <h2>7. Changes</h2>
        <p>
          If this policy ever changes, the updated version will be shown before your next quiz — not
          buried in a settings menu.
        </p>

        <h2>8. Contact</h2>
        <p>
          Questions, deletions, complaints, praise: <strong>Message Oni on Telegram</strong>. A real
          request gets a real answer.
        </p>
      </div>

      <button
        type="button"
        className="privacy-to-top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        Back to the top
        <ChevronUp size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  )
}
