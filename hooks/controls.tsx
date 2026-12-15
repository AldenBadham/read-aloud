import type { On } from 'claude-code'

import { disable, enable, replay, stop, toggleAuto } from './actions'
import { messages } from './locales'
import { openSettings } from './pane'
import { getIsReading, getSpeech } from './state'
import { currentVoice } from './voices'

// U+FE0E asks for the plain glyph, in the text's colour, over the emoji.
const ICON = {
  voiceOn: '🔊\uFE0E',
  voiceOff: '🔇\uFE0E',
  play: '▶\uFE0E',
  stop: '■',
  autoOn: '🔁\uFE0E',
  autoOff: '⊘',
  settings: '⚙\uFE0E',
}

/** The band above the prompt: on or off, then the playback controls, then the voice and its settings. */
export function registerControls(on: On): void {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const speech = await getSpeech($)

    if (e.props.hasSurvey || speech === null) {
      return next(e)
    }

    const { Box, Button, Text } = $.ui.resolve(e)
    const t = await messages($)
    const isReading = await getIsReading($)
    const voice = currentVoice(speech)

    return (
      <Box width="100%" justifyContent="space-between" alignItems="center">
        <Button
          key="toggle"
          label={speech.isEnabled ? t.disable : t.enable}
          onPress={() => (speech.isEnabled ? disable($) : enable($))}
        >
          <Text>{speech.isEnabled ? ICON.voiceOn : ICON.voiceOff}</Text>
        </Button>
        <Box alignItems="center" gap={1}>
          <Button key="play" label={t.play} onPress={() => replay($)}>
            <Text>{ICON.play}</Text>
          </Button>
          <Button
            key="auto"
            label={speech.isAuto ? t.disableAuto : t.enableAuto}
            onPress={() => toggleAuto($)}
          >
            <Text>{speech.isAuto ? ICON.autoOn : ICON.autoOff}</Text>
          </Button>
          <Button key="stop" label={t.stop} onPress={() => stop($)}>
            <Text dimColor={!isReading}>{ICON.stop}</Text>
          </Button>
        </Box>
        <Button key="settings" label={t.openSettings(voice?.name)} onPress={() => openSettings($)}>
          <Text>
            {voice?.name ?? t.chooseVoice} {ICON.settings}
          </Text>
        </Button>
      </Box>
    )
  })
}
