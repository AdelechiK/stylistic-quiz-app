import { useState } from 'react'
import { Send, Share } from 'lucide-react'
import { OniLogo } from '../components/OniLogo'
import { ShareSheet, type SharePayload } from '../components/ShareSheet'
import { useQuiz } from '../state/QuizContext'
import { appUrl, quizShareText } from '../lib/share'
import { openPrivacy } from '../lib/navigation'

export function Invitation() {
  const { dispatch, toast } = useQuiz()
  const [sheet, setSheet] = useState<SharePayload | null>(null)

  const openShare = () =>
    setSheet({ title: 'Share Quiz', text: quizShareText(), url: appUrl() })

  return (
    <div className="screen screen-invite">
      <div className="invite-top">
        <p className="t13">Delivered by Oni</p>
        <p className="t15 dim">personal AI agent</p>
      </div>

      <div className="invite-logo">
        <OniLogo size={140} />
      </div>

      <p className="invite-line t17">
        <span className="invite-adel">Adel</span> invites you to take part in:
      </p>
      <h1 className="t26 invite-title">Stylistic Devices Quiz</h1>

      <button
        type="button"
        className="btn btn-accent invite-cta"
        onClick={() => dispatch({ type: 'GO_NAME' })}
      >
        Let's Go!
      </button>

      <p className="invite-consent t15">
        By continuing, you agree to
        <button type="button" className="invite-policy" onClick={() => openPrivacy()}>
          Oni's Privacy Policy
        </button>
      </p>

      <footer className="invite-footer">
        <button type="button" className="link" onClick={openShare}>
          <Share size={18} strokeWidth={2} aria-hidden="true" />
          Share Quiz
        </button>
        <a
          className="link"
          href="https://t.me/OniCoderBot"
          target="_blank"
          rel="noreferrer"
          aria-label="Message Oni on Telegram"
        >
          Message Oni on Telegram
          <Send size={16} strokeWidth={2} aria-hidden="true" />
        </a>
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
