import type { EngineInterface } from 'claude-code'

import { checkReading, run } from './engine'
import { messages } from './locales'
import { getSpeech } from './state'

const PERIOD_MS = 1000

/** Follows what changes outside this session: readings, shared settings, a download. */
export function startTracking($: EngineInterface): void {
  let lastMark = ''

  const timer = $.clock.every(PERIOD_MS, async () => {
    try {
      const mark = await checkReading($)
      const install = (await getSpeech($))?.install
      const isDownloading = install != null && install.error === null

      if (mark !== lastMark || isDownloading) {
        lastMark = mark
        await run($, ['status'])
      }
    } catch (error) {
      timer.cancel()
      $.ui.toast((await messages($)).trackingStopped(String(error)))
    }
  })
}
