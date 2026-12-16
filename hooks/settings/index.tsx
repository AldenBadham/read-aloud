import type { On } from 'claude-code'

import { run } from '../engine'
import { messages } from '../locales'
import { PANE } from '../pane'
import { getFailure, getIsVoiceListShown, getSpeech } from '../state'
import { drawHome } from './home'
import { drawVoiceList } from './voice-list'

/** The settings pane: a home screen, and the list of voices behind it. */
export function registerSettings(on: On): void {
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const speech = await getSpeech($)
    const elements = $.ui.resolve(e)
    const t = await messages($)

    if (speech === null) {
      const { Box, Button, Text } = elements

      return (
        <Box flexDirection="column" gap={1} padding={1}>
          <Text>{t.engineFailed((await getFailure($)) ?? '')}</Text>
          <Button key="retry" label={t.retry} onPress={() => run($, ['status'])} />
        </Box>
      )
    }

    return (await getIsVoiceListShown($))
      ? drawVoiceList($, elements, t, speech)
      : drawHome($, elements, t, speech)
  })
}
