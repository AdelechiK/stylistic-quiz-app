import type { Mode } from './questions'

export interface ModeMeta {
  label: string
  subtitle: string
  color: string
}

export const MODE_META: Record<Mode, ModeMeta> = {
  mixed: { label: 'Mixed', subtitle: 'everything, shuffled', color: 'var(--mixed)' },
  def: { label: 'Definitions', subtitle: 'what does this term mean?', color: 'var(--def)' },
  ex: { label: 'Examples', subtitle: 'name that device', color: 'var(--ex)' },
  custom: { label: 'Custom', subtitle: 'build your own practice set', color: 'var(--custom)' },
}

export const MODE_ORDER: Mode[] = ['mixed', 'def', 'ex', 'custom']
