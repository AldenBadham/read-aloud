import type { EngineInterface } from 'claude-code'

import { messages } from './locales'
import { showLanguage } from './state'

/** The settings pane's id; settings.tsx draws it. */
export const PANE = 'settings'

export async function openSettings($: EngineInterface): Promise<void> {
  await showLanguage($, null)
  const { settings: title } = await messages($)
  await $.ui.open({ id: PANE, title, focus: true, closeOnEscape: true })
}
