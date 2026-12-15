import type { On } from 'claude-code'

import { disable, enable, replay, stop, toggleAuto } from './actions'
import { run } from './engine'
import { messages } from './locales'
import { openSettings } from './pane'
import { getFailure, getIsReading, getSpeech } from './state'
import { currentDownload, currentVoice } from './voices'

// U+FE0E asks for the plain glyph, in the text's colour, over the emoji.
const ICON = {
  voiceOn: '🔊\uFE0E',
  voiceOff: '🔇\uFE0E',
  play: '▶\uFE0E',
  stop: '■',
  autoOn: '🔁\uFE0E',
  autoOff: '⊘',
  settings: '⚙\uFE0E',
  download: '↓',
}

/** The band above the prompt: on or off, then the playback controls, then the voice and its settings. */
export function registerControls(on: On): void {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const speech = await getSpeech($)

    const failure = await getFailure($)

    if (e.props.hasSurvey || (speech === null && failure === null)) {
      return next(e)
    }

    const { Box, Button, Text } = $.ui.resolve(e)
    const t = await messages($)

    if (speech === null) {
      return (
        <Box width="100%" justifyContent="space-between" alignItems="center" gap={1}>
          <Text dimColor>{t.engineFailed(failure ?? '')}</Text>
          <Button key="retry" label={t.retry} onPress={() => run($, ['status'])} />
        </Box>
      )
    }

    const isReading = await getIsReading($)
    const voice = currentVoice(speech)
    const download = currentDownload(speech)
    const voiceText = download
      ? `${ICON.download} ${t.percent(download.percent)}`
      : (voice?.name ?? t.chooseVoice)

    return (
      // Three equal parts: the middle stays centred however long the voice's name.
      <Box width="100%" alignItems="center">
        <Box width="33%" justifyContent="flex-start">
          <Button
            key="toggle"
            label={speech.isEnabled ? t.disable : t.enable}
            onPress={() => (speech.isEnabled ? disable($) : enable($))}
          >
            <Text>{speech.isEnabled ? ICON.voiceOn : ICON.voiceOff}</Text>
          </Button>
        </Box>
        <Box width="34%" justifyContent="center" alignItems="center" gap={1}>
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
        <Box width="33%" justifyContent="flex-end">
          <Button
            key="settings"
            label={t.openSettings(voice?.name, download)}
            onPress={() => openSettings($)}
          >
            <Text>
              {voiceText} {ICON.settings}
            </Text>
          </Button>
        </Box>
      </Box>
    )
  })
}
