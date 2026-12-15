import type { EngineInterface } from 'claude-code'

import { followInstall } from './actions'
import { checkReading, run } from './engine'
import { messages } from './locales'
import { getSpeech } from './state'
import { currentDownload } from './voices'

const PERIOD_MS = 1000

/** Follows what changes outside this session: readings, shared settings, a download. */
export function startTracking($: EngineInterface): void {
  let lastMark = ''

  const timer = $.clock.every(PERIOD_MS, async () => {
    try {
      const mark = await checkReading($)
      const speech = await getSpeech($)

      if (speech && (mark !== lastMark || currentDownload(speech))) {
        lastMark = mark
        await run($, ['status'])
        await followInstall($)
      }
    } catch (error) {
      timer.cancel()
      $.ui.toast((await messages($)).trackingStopped(String(error)))
    }
  })
}
