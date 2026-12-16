import type { EngineInterface } from 'claude-code'

import { messages } from './locales'
import { getSpeech, showVoiceList } from './state'

/** The settings pane's id; settings/ draws it. */
export const PANE = 'settings'

/** Opens the settings; without a voice yet, on the list to choose one from. */
export async function openSettings($: EngineInterface): Promise<void> {
  await showVoiceList($, !(await getSpeech($))?.current)
  const { settings: title } = await messages($)
  await $.ui.open({ id: PANE, title, focus: true, closeOnEscape: true })
}
