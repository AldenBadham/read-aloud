import type { Register } from 'claude-code'

import { declareCommand, registerCommand } from './command'
import { registerControls } from './controls'
import { configure, run } from './engine'
import { loadLocale, messages } from './locales'
import { getIsReading, getSpeech } from './state'
import { registerSettings } from './settings'
import { startTracking } from './tracking'
import { isSessionShown } from './window'

/** Wires the session's events to the voice. Nothing here asks the model. */
export const register: Register = (on, options) => {
  configure(String(options.python), String(options.dataFolder))

  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await loadLocale($)
    await declareCommand($)
    await run($, ['status'])
    startTracking($)

    return started
  })

  // Writing to Claude cuts this session's reading, unless the settings say not to.
  on('prompt.submit', async ($, e, next) => {
    const submitted = await next(e)

    const isPrompt = !e.command && !e.isMeta

    if (isPrompt && (await getSpeech($))?.isCutByPrompt && (await getIsReading($))) {
      await run($, ['stop', '--own'])
    }

    return submitted
  })

  on('turn.complete', async ($, e, next) => {
    const ended = await next(e)
    const speech = await getSpeech($)
    const isAnswer = e.agentId === undefined && e.reason === 'answer' && e.answer.trim() !== ''

    if (isAnswer && speech?.isEnabled && speech.current) {
      try {
        if (await isSessionShown($)) {
          await run($, ['speak'], e.answer)
        }
      } catch (error) {
        $.ui.toast((await messages($)).windowUnknown(String(error)))
      }
    }

    return ended
  })

  registerCommand(on)
  registerControls(on)
  registerSettings(on)
}
