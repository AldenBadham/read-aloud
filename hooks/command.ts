import type { EngineInterface, On } from 'claude-code'

import { disable, enable, replay, setVoice, stop, toggleAuto } from './actions'
import { messages } from './locales'
import { getSpeech } from './state'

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
    const current = await getSpeech($)

    if (current === null) {
      return { text: t.engineFailed(NAME), isTextDisplayOnly: true }
    }

    const voice = current.voices.find(v => v.id === current.voice)?.name ?? current.voice
    const status = t.status(current.isEnabled, voice, current.isAuto)
    const help = t.commandHelp(NAME, current.voices.map(v => v.id).join(', '))

    return { text: `${status} ${help}`, isTextDisplayOnly: true }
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
  }

  const voices = (await getSpeech($))?.voices ?? []

  if (voices.some(v => v.id === action)) {
    await setVoice($, action)
  }
}
