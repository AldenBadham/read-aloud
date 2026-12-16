import type { Elements } from 'claude-code'

/** What the screens are drawn with, on any surface. */
export type PaneElements = Pick<
  Elements['desktop'],
  'Box' | 'Button' | 'Link' | 'Progress' | 'Select' | 'Text'
>
