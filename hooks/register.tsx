import type { Register } from 'claude-code'

import { speak } from './actions'
import { declareCommand, registerCommand } from './command'
import { registerControls } from './controls'
import { configure, run } from './engine'
import { loadLocale, messages } from './locales'
import { getIsReading, getSpeech } from './state'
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

  // Writing to Claude cuts this session's reading.
  on('prompt.submit', async ($, e, next) => {
    const submitted = await next(e)

    if (!e.command && !e.isMeta && (await getIsReading($))) {
      await run($, ['stop', '--own'])
    }

    return submitted
  })

  on('turn.complete', async ($, e, next) => {
    const ended = await next(e)
    const isAnswer = e.agentId === undefined && e.reason === 'answer' && e.answer.trim() !== ''

    if (isAnswer && (await getSpeech($))?.isEnabled) {
      try {
        if (await isSessionShown($)) {
          await speak($, e.answer)
        }
      } catch (error) {
        $.ui.toast((await messages($)).windowUnknown(String(error)))
      }
    }

    return ended
  })

  registerCommand(on)
  registerControls(on)
}
