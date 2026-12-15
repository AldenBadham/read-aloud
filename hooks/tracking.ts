import type { EngineInterface } from 'claude-code'

import { checkReading, run } from './engine'
import { messages } from './locales'

const PERIOD_MS = 1000

/** Follows what changes outside this session: readings and shared settings. */
export function startTracking($: EngineInterface): void {
  let lastChange = 0

  const timer = $.clock.every(PERIOD_MS, async () => {
    try {
      const change = await checkReading($)

      if (change !== lastChange) {
        lastChange = change
        await run($, ['status'])
      }
    } catch (error) {
      timer.cancel()
      $.ui.toast((await messages($)).trackingStopped(String(error)))
    }
  })
}
