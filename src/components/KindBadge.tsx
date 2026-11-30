import { BookOpen, Quote } from 'lucide-react'
import type { QuestionKind } from '../data/questions'

const LABELS: Record<QuestionKind, string> = {
  def: 'Definitions',
  ex: 'Examples',
}

export function KindBadge({ kind }: { kind: QuestionKind }) {
  const Icon = kind === 'def' ? BookOpen : Quote
  return (
    <span className={`kind-badge kind-${kind}`}>
      <span>{LABELS[kind]}</span>
      <Icon size={18} strokeWidth={2} aria-hidden="true" />
    </span>
  )
}
