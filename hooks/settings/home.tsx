import type { EngineInterface } from 'claude-code'

import type { Speech } from '../../types'
import {
  chooseVoice,
  disable,
  enable,
  setExtent,
  setVolume,
  toggleAuto,
  toggleCutByPrompt,
} from '../actions'
import type { Messages } from '../locales'
import { showVoiceList } from '../state'
import { currentLanguage, currentVoice } from '../voices'
import { drawDownload } from './download'
import type { PaneElements } from './elements'

const EXTENTS = ['full', 'opening'] as const
const VOLUMES = [25, 50, 75, 100]
const ICON = { on: '☑\uFE0E', off: '☐', hear: '▶\uFE0E' }
const REPOSITORY = 'https://github.com/AldenBadham/read-aloud'

/** The voice in use, then how it reads: a setting a row, its control on the right. */
export function drawHome(
  $: EngineInterface,
  elements: PaneElements,
  t: Messages,
  speech: Speech,
) {
  const { Box, Button, Link, Text } = elements
  const language = currentLanguage(speech)
  const voice = currentVoice(speech)

  const checkbox = (key: string, text: string, isOn: boolean, onPress: () => Promise<void>) => (
    <Box key={`row-${key}`} justifyContent="space-between" alignItems="center" gap={1}>
      <Text>{text}</Text>
      <Button key={key} label={`${text}: ${isOn ? t.on : t.off}`} onPress={onPress}>
        <Text>{isOn ? ICON.on : ICON.off}</Text>
      </Button>
    </Box>
  )

  const choice = (key: string, text: string, isChosen: boolean, onPress: () => Promise<void>) => (
    <Button
      key={key}
      label={isChosen ? `${text}, ${t.chosen}` : text}
      variant={isChosen ? 'primary' : 'secondary'}
      onPress={onPress}
    >
      <Text>{text}</Text>
    </Button>
  )

  return (
    <Box flexDirection="column" gap={1} padding={1}>
      <Box flexDirection="column" gap={1} padding={1} backgroundColor="userMessageBackground">
        <Box flexDirection="column">
          <Text size="title" weight="semibold">
            {voice?.name ?? t.noVoice}
          </Text>
          {language && voice && (
            <Text dimColor>
              {language.name} · {voice.isNative ? t.native : t.accent(voice.origin)}
            </Text>
          )}
        </Box>
        <Box gap={1} flexWrap="wrap">
          {language && voice && (
            <Button
              key="hear"
              label={t.hear(voice.name)}
              onPress={() => chooseVoice($, language.id, voice.id)}
            >
              <Text>
                {ICON.hear} {t.hearShort}
              </Text>
            </Button>
          )}
          <Button
            key="change-voice"
            label={voice ? t.changeVoice : t.chooseVoice}
            variant="primary"
            onPress={() => showVoiceList($, true)}
          />
        </Box>
      </Box>
      {drawDownload($, elements, t, speech)}

      {checkbox('session', t.sessionSetting, speech.isEnabled, () =>
        speech.isEnabled ? disable($) : enable($),
      )}
      <Box flexDirection="column">
        {checkbox('auto', t.autoSetting, speech.isAuto, () => toggleAuto($))}
        <Text dimColor size="footnote">
          {t.autoNotice}
        </Text>
      </Box>
      {checkbox('interrupt', t.cutByPrompt, speech.isCutByPrompt, () => toggleCutByPrompt($))}
      <Box justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap">
        <Text>{t.extent}</Text>
        <Box gap={1}>
          {EXTENTS.map(extent =>
            choice(`extent-${extent}`, t.extents[extent], extent === speech.extent, () =>
              setExtent($, extent),
            ),
          )}
        </Box>
      </Box>
      <Box justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap">
        <Text>{t.volume}</Text>
        <Box gap={1}>
          {VOLUMES.map(percent =>
            choice(`volume-${percent}`, String(percent), percent === speech.volume, () =>
              setVolume($, percent),
            ),
          )}
        </Box>
      </Box>

      <Text dimColor size="footnote">
        <Link href={`${REPOSITORY}#licenses`} label={t.licenses} />
        {' · '}
        <Link
          href={`${REPOSITORY}/blob/main/docs/ADDING_A_LANGUAGE.md`}
          label={t.addLanguage}
        />
      </Text>
    </Box>
  )
}
