import type { EngineInterface } from 'claude-code'

import type { Language, Speech, Voice } from '../../types'
import { chooseVoice, installVoice } from '../actions'
import type { Messages } from '../locales'
import {
  getAreAllVoicesShown,
  getConfirmedVoice,
  getLocale,
  getShownLanguage,
  setConfirmedVoice,
  showAllVoices,
  showLanguage,
  showVoiceList,
} from '../state'
import {
  currentDownload,
  currentLanguage,
  currentVoice,
  isRestricted,
  readyVoice,
  suggestedLanguage,
} from '../voices'
import { drawDownload } from './download'
import type { PaneElements } from './elements'

/** Voices to download that are listed at first, the native ones leading. */
const FIRST_COUNT = 4
const ICON = { inUse: '●', installed: '○', download: '↓', back: '←' }

/** A language's voices: those on this computer, then those to download. */
export async function drawVoiceList(
  $: EngineInterface,
  elements: PaneElements,
  t: Messages,
  speech: Speech,
) {
  const { Box, Button, Link, Select, Text } = elements
  const shownId = await getShownLanguage($)
  const shown =
    speech.languages.find(l => l.id === shownId) ?? suggestedLanguage(speech, await getLocale($))
  const inUse = currentLanguage(speech)
  const confirmed = await getConfirmedVoice($)
  const isDownloading = currentDownload(speech) !== null

  const installed = shown?.voices.filter(v => v.isInstalled) ?? []
  const missing = shown?.voices.filter(v => !v.isInstalled) ?? []
  const listed = (await getAreAllVoicesShown($)) ? missing : missing.slice(0, FIRST_COUNT)
  const hiddenCount = missing.length - listed.length

  const pickLanguage = async (language: Language) => {
    await showLanguage($, language.id)
    const ready = readyVoice(language)

    // A language that can already speak is taken at once.
    if (ready && language !== inUse) {
      await chooseVoice($, language.id, ready.id)
    }
  }

  const row = (language: Language, v: Voice) => {
    const isInUse = language === inUse && v === currentVoice(speech)

    return (
      <Box key={`row-${v.id}`} justifyContent="space-between" alignItems="center" gap={1}>
        <Box flexDirection="column">
          <Text>
            {v.isInstalled ? `${isInUse ? ICON.inUse : ICON.installed} ` : ''}
            {v.name}
          </Text>
          <Text dimColor size="footnote">
            {v.isNative ? '' : `${t.accent(v.origin)} · `}
            <Link href={v.source} label={t.license(v.license)} />
          </Text>
        </Box>
        {v.isInstalled ? useControl(language, v, isInUse) : downloadControl(language, v)}
      </Box>
    )
  }

  const useControl = (language: Language, v: Voice, isInUse: boolean) =>
    isInUse ? (
      <Text dimColor>{t.inUse}</Text>
    ) : (
      <Button
        key={`voice-${v.id}`}
        label={t.useVoice(v.name)}
        onPress={() => chooseVoice($, language.id, v.id)}
      >
        <Text>{t.use}</Text>
      </Button>
    )

  const downloadControl = (language: Language, v: Voice) => {
    const size = language.megabytes ? t.size(language.megabytes) : t.download

    // One download at a time.
    return isDownloading ? (
      <Text dimColor>{size}</Text>
    ) : (
      <Button
        key={`voice-${v.id}`}
        label={t.downloadVoice(v.name, language.megabytes, t.license(v.license))}
        onPress={() =>
          isRestricted(v) ? setConfirmedVoice($, v.id) : installVoice($, language.id, v.id)
        }
      >
        <Text>
          {ICON.download} {size}
        </Text>
      </Button>
    )
  }

  const licenseWarning = (language: Language, v: Voice) => (
    <Box
      key={`warning-${v.id}`}
      flexDirection="column"
      gap={1}
      padding={1}
      backgroundColor="userMessageBackground"
    >
      <Text>{v.license === null ? t.licenseUnknown : t.licenseNonCommercial}</Text>
      <Box gap={1} flexWrap="wrap">
        <Button
          key="confirm"
          label={t.confirmDownload(language.megabytes)}
          onPress={() => installVoice($, language.id, v.id)}
        />
        <Button key="decline" label={t.cancel} onPress={() => setConfirmedVoice($, null)} />
      </Box>
    </Box>
  )

  return (
    <Box flexDirection="column" gap={1} padding={1}>
      <Box justifyContent="space-between" alignItems="center" gap={1}>
        <Button key="back" label={t.back} onPress={() => showVoiceList($, false)}>
          <Text>
            {ICON.back} {t.back}
          </Text>
        </Button>
        {shown && (
          <Select
            key="language"
            label={t.language}
            autoFocus
            value={shown.id}
            options={speech.languages.map(l => ({ value: l.id, label: l.name }))}
            onSelect={id => {
              void pickLanguage(speech.languages.find(l => l.id === id) ?? shown)
            }}
          />
        )}
      </Box>
      {shown && shown !== inUse && (
        <Text dimColor>
          {inUse
            ? t.stillInUse(inUse.name, currentVoice(speech)?.name ?? '')
            : t.firstVoice(shown.megabytes)}
        </Text>
      )}
      {drawDownload($, elements, t, speech)}

      {shown && installed.length > 0 && (
        <Box flexDirection="column" gap={1}>
          <Text weight="semibold">{t.onThisComputer}</Text>
          {installed.map(v => row(shown, v))}
        </Box>
      )}
      {shown && listed.length > 0 && (
        <Box flexDirection="column" gap={1}>
          <Text weight="semibold">{t.toDownload}</Text>
          {listed.flatMap(v =>
            confirmed === v.id && !isDownloading
              ? [row(shown, v), licenseWarning(shown, v)]
              : [row(shown, v)],
          )}
        </Box>
      )}
      {hiddenCount > 0 && (
        <Button
          key="all-voices"
          label={t.showAllVoices(hiddenCount)}
          onPress={() => showAllVoices($)}
        />
      )}
      <Text dimColor size="footnote">
        {t.licenseNotice}
      </Text>
    </Box>
  )
}
