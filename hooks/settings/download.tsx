import type { EngineInterface } from 'claude-code'

import type { Speech } from '../../types'
import { cancelInstall, installVoice } from '../actions'
import type { Messages } from '../locales'
import { currentDownload, installName } from '../voices'
import type { PaneElements } from './elements'

/** The download under way, or the one that failed; nothing otherwise. */
export function drawDownload(
  $: EngineInterface,
  { Box, Button, Progress, Text }: PaneElements,
  t: Messages,
  speech: Speech,
) {
  const { install } = speech

  if (install === null) {
    return null
  }

  if (currentDownload(speech)) {
    const { megabytes, totalMegabytes: total } = install

    return (
      <Box key="download" justifyContent="space-between" alignItems="center" gap={1}>
        <Progress
          label={t.downloading(installName(speech))}
          valueText={t.received(megabytes, total)}
          {...(total ? { value: megabytes, max: total } : {})}
        />
        <Button key="cancel" label={t.cancel} onPress={() => cancelInstall($)} />
      </Box>
    )
  }

  const isInterrupted = install.error === 'interrupted'

  return (
    <Box key="download" flexDirection="column" gap={1}>
      <Text weight="semibold">{t.downloadFailed(installName(speech))}</Text>
      <Text>{isInterrupted ? t.interrupted : t.checkConnection}</Text>
      {!isInterrupted && (
        <Text dimColor size="footnote">
          {install.error}
        </Text>
      )}
      <Box gap={1} flexWrap="wrap">
        <Button
          key="retry"
          label={t.retry}
          onPress={() => installVoice($, install.language, install.voice)}
        />
        <Button key="dismiss" label={t.dismiss} onPress={() => cancelInstall($)} />
      </Box>
    </Box>
  )
}
