import type { EngineInterface, On } from 'claude-code'

import { disable, enable, replay, stop, toggleAuto } from './actions'
import { messages } from './locales'
import { openSettings } from './pane'
import { getSpeech } from './state'
import { currentVoice } from './voices'

const NAME = 'read-aloud'

export async function declareCommand($: EngineInterface): Promise<void> {
  const { commandDescription: description } = await messages($)
  // Immediate: stopping must not wait for the turn to end.
  await $.command.register({ name: NAME, description, immediate: true })
}

/** /read-aloud, the keyboard's way to the same controls; no model turn. */
export function registerCommand(on: On): void {
  on('command.run', { command: NAME }, async ($, e) => {
    await execute($, e.args.trim().toLowerCase())
    const t = await messages($)
    const speech = await getSpeech($)

    if (speech === null) {
      return { text: t.engineFailed(NAME), isTextDisplayOnly: true }
    }

    const voice = currentVoice(speech)?.name ?? t.chooseVoice
    const status = t.status(speech.isEnabled, voice, speech.isAuto)

    return { text: `${status} ${t.commandHelp(NAME)}`, isTextDisplayOnly: true }
  })
}

async function execute($: EngineInterface, action: string): Promise<void> {
  switch (action) {
    case 'on':
      return enable($)
    case 'off':
      return disable($)
    case 'play':
      return replay($)
    case 'stop':
      return stop($)
    case 'auto':
      return toggleAuto($)
    case 'settings':
      return openSettings($)
  }
}
