import type { On } from 'claude-code'

import type { Extent, Language, Voice } from '../types'
import {
  cancelInstall,
  chooseVoice,
  installVoice,
  setExtent,
  setVolume,
  toggleAuto,
  toggleCutByPrompt,
} from './actions'
import { messages } from './locales'
import { PANE } from './pane'
import {
  getAreAllVoicesShown,
  getShownLanguage,
  getSpeech,
  showAllVoices,
  showLanguage,
} from './state'
import { currentLanguage, currentVoice } from './voices'

const VOLUMES = ['25', '50', '75', '100']
const ICON = { inUse: '●', installed: '○', download: '↓', on: '☑\uFE0E', off: '☐' }
const LINK = {
  model: 'https://huggingface.co/kyutai/pocket-tts',
  addLanguage: 'https://github.com/AldenBadham/read-aloud/blob/main/docs/ADDING_A_LANGUAGE.md',
}

/** The settings pane: the voice, then how it reads. */
export function registerSettings(on: On): void {
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e, next) => {
    const speech = await getSpeech($)
    const inUse = speech && currentLanguage(speech)
    const shownId = (await getShownLanguage($)) ?? inUse?.id ?? speech?.languages[0]?.id
    const shown = speech?.languages.find(l => l.id === shownId)

    if (!speech || !shown) {
      return next(e)
    }

    const { Box, Button, Link, Progress, Select, Text } = $.ui.resolve(e)
    const t = await messages($)
    const { install } = speech
    const isDownloading = install !== null && install.error === null
    const installing = speech.languages
      .find(l => l.id === install?.language)
      ?.voices.find(v => v.id === install?.voice)

    const isMain = (v: Voice) => v.isNative || v.isInstalled
    const areAllShown = (await getAreAllVoicesShown($)) || !shown.voices.some(isMain)
    const voices = shown.voices.filter(v => areAllShown || isMain(v))
    const hiddenCount = shown.voices.length - voices.length

    const isInUse = (v: Voice) => shown === inUse && v === currentVoice(speech)
    const take = (v: Voice) =>
      v.isInstalled ? chooseVoice($, shown.id, v.id) : installVoice($, shown.id, v.id)

    const voiceRow = (v: Voice) => (
      <Box key={`row-${v.id}`} justifyContent="space-between" alignItems="center" gap={1}>
        <Button key={`voice-${v.id}`} label={voiceLabel(v)} onPress={() => take(v)}>
          <Text>
            {isInUse(v) ? ICON.inUse : v.isInstalled ? ICON.installed : ICON.download} {v.name}
          </Text>
          <Text dimColor>{detailOf(v)}</Text>
        </Button>
        <Text dimColor size="footnote">
          <Link href={v.source} label={t.license(v.license)} />
        </Text>
      </Box>
    )

    const voiceLabel = (v: Voice) => {
      if (isInUse(v)) {
        return t.voiceInUse(v.name)
      }

      return v.isInstalled ? t.useVoice(v.name) : t.downloadVoice(v.name, shown.megabytes)
    }

    const detailOf = (v: Voice) =>
      [
        v.isNative ? '' : t.accent(v.origin),
        !v.isInstalled && shown.megabytes ? t.size(shown.megabytes) : '',
      ]
        .filter(Boolean)
        .map(detail => ` · ${detail}`)
        .join('')

    const pickLanguage = async (language: Language) => {
      await showLanguage($, language.id)
      const ready = language.voices.find(v => v.isInstalled)

      // A language that can already speak is taken at once.
      if (ready && language !== inUse) {
        await chooseVoice($, language.id, ready.id)
      }
    }

    return (
      <Box flexDirection="column" gap={1} padding={1}>
        <Text weight="semibold" size="heading">
          {t.voice}
        </Text>
        <Select
          key="language"
          label={t.language}
          value={shown.id}
          options={speech.languages.map(l => ({ value: l.id, label: l.name }))}
          onSelect={id => {
            void pickLanguage(speech.languages.find(l => l.id === id) ?? shown)
          }}
        />
        {shown !== inUse && (
          <Text dimColor>
            {inUse
              ? t.stillInUse(inUse.name, currentVoice(speech)?.name ?? '')
              : t.firstVoice(shown.megabytes)}
          </Text>
        )}
        {installing && isDownloading && (
          <Box justifyContent="space-between" alignItems="center" gap={1}>
            <Progress
              label={t.downloading(installing.name)}
              valueText={t.received(install.megabytes, install.totalMegabytes)}
              {...(install.totalMegabytes
                ? { value: install.megabytes, max: install.totalMegabytes }
                : {})}
            />
            <Button key="cancel" label={t.cancel} onPress={() => cancelInstall($)} />
          </Box>
        )}
        {installing && install?.error && (
          <Box flexDirection="column">
            <Text color="error">{t.downloadFailed(installing.name)}</Text>
            <Text dimColor size="footnote">
              {install.error}
            </Text>
            <Box gap={1}>
              <Button
                key="retry"
                label={t.retry}
                onPress={() => installVoice($, install.language, install.voice)}
              />
              <Button key="dismiss" label={t.dismiss} onPress={() => cancelInstall($)} />
            </Box>
          </Box>
        )}
        <Box flexDirection="column">{voices.map(voiceRow)}</Box>
        {hiddenCount > 0 && (
          <Button
            key="all-voices"
            label={t.showAllVoices(hiddenCount)}
            onPress={() => showAllVoices($)}
          />
        )}

        <Text weight="semibold" size="heading">
          {t.reading}
        </Text>
        <Button key="auto" label={t.autoSetting} onPress={() => toggleAuto($)}>
          <Text>
            {speech.isAuto ? ICON.on : ICON.off} {t.autoSetting}
          </Text>
        </Button>
        <Button key="interrupt" label={t.cutByPrompt} onPress={() => toggleCutByPrompt($)}>
          <Text>
            {speech.isCutByPrompt ? ICON.on : ICON.off} {t.cutByPrompt}
          </Text>
        </Button>
        <Select
          key="extent"
          label={t.extent}
          value={speech.extent}
          options={[
            { value: 'full', label: t.extentFull },
            { value: 'opening', label: t.extentOpening },
          ]}
          onSelect={value => {
            void setExtent($, value as Extent)
          }}
        />
        <Select
          key="volume"
          label={t.volume}
          value={String(speech.volume)}
          options={VOLUMES.map(value => ({ value, label: `${value} %` }))}
          onSelect={value => {
            void setVolume($, value)
          }}
        />

        <Text dimColor size="footnote">
          {t.licenseNotice}
        </Text>
        <Box gap={1}>
          <Link href={LINK.model} label={t.modelLicense} />
          <Link href={LINK.addLanguage} label={t.addLanguage} />
        </Box>
      </Box>
    )
  })
}
