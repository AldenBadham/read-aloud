import type { On } from 'claude-code'

import type { Extent, Language, Voice } from '../types'
import {
  cancelInstall,
  chooseVoice,
  disable,
  enable,
  installVoice,
  setExtent,
  setVolume,
  toggleAuto,
  toggleCutByPrompt,
} from './actions'
import { run } from './engine'
import { messages } from './locales'
import { PANE } from './pane'
import {
  getAreAllVoicesShown,
  getConfirmedVoice,
  getFailure,
  getLocale,
  getShownLanguage,
  getSpeech,
  setConfirmedVoice,
  showAllVoices,
  showLanguage,
} from './state'
import {
  currentDownload,
  currentLanguage,
  currentVoice,
  installName,
  isRestricted,
  readyVoice,
  suggestedLanguage,
} from './voices'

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
    const { Box, Button, Link, Progress, Select, Text } = $.ui.resolve(e)
    const t = await messages($)

    if (speech === null) {
      return (
        <Box flexDirection="column" gap={1} padding={1}>
          <Text>{t.engineFailed((await getFailure($)) ?? '')}</Text>
          <Button key="retry" label={t.retry} onPress={() => run($, ['status'])} />
        </Box>
      )
    }

    const shownId = await getShownLanguage($)
    const shown =
      speech.languages.find(l => l.id === shownId) ??
      suggestedLanguage(speech, await getLocale($))

    if (shown === undefined) {
      return next(e)
    }

    const inUse = currentLanguage(speech)
    const confirmed = await getConfirmedVoice($)
    const { install } = speech
    const download = currentDownload(speech)
    const isInstalling = (v: Voice) => shown.id === install?.language && v.id === install.voice

    const isMain = (v: Voice) => v.isNative || v.isInstalled || isInstalling(v)
    const areAllShown = (await getAreAllVoicesShown($)) || !shown.voices.some(isMain)
    const voices = shown.voices.filter(v => areAllShown || isMain(v))
    const hiddenCount = shown.voices.length - voices.length

    const isInUse = (v: Voice) => shown === inUse && v === currentVoice(speech)
    const take = (v: Voice) => {
      if (v.isInstalled) {
        return chooseVoice($, shown.id, v.id)
      }

      return isRestricted(v) ? setConfirmedVoice($, v.id) : installVoice($, shown.id, v.id)
    }

    const voiceRow = (v: Voice) => {
      if (install && isInstalling(v)) {
        return installStatus(install)
      }

      const icon = isInUse(v) ? ICON.inUse : v.isInstalled ? ICON.installed : ICON.download

      return (
        <Box key={`row-${v.id}`} flexDirection="column">
          <Box justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap">
            {download && !v.isInstalled ? (
              // One download at a time.
              <Text dimColor>
                {icon} {v.name}
                {detailOf(v)}
              </Text>
            ) : (
              <Button key={`voice-${v.id}`} label={voiceLabel(v)} onPress={() => take(v)}>
                <Text>
                  {icon} {v.name}
                </Text>
                <Text dimColor>{detailOf(v)}</Text>
              </Button>
            )}
            <Text dimColor size="footnote">
              <Link href={v.source} label={t.license(v.license)} />
            </Text>
          </Box>
          {confirmed === v.id && !v.isInstalled && !download && licenseWarning(v)}
        </Box>
      )
    }

    const licenseWarning = (v: Voice) => (
      <Box flexDirection="column" gap={1} paddingX={1}>
        <Text>{v.license === null ? t.licenseUnknown : t.licenseNonCommercial}</Text>
        <Box gap={1} flexWrap="wrap">
          <Button
            key="confirm"
            label={t.confirmDownload(shown.megabytes)}
            onPress={() => installVoice($, shown.id, v.id)}
          />
          <Button key="decline" label={t.cancel} onPress={() => setConfirmedVoice($, null)} />
        </Box>
      </Box>
    )

    /** The download under way, or the one that failed. */
    const installStatus = (current: NonNullable<typeof install>) =>
      download ? (
        <Box key="install" justifyContent="space-between" alignItems="center" gap={1}>
          <Progress
            label={t.downloading(download.name)}
            valueText={t.received(current.megabytes, current.totalMegabytes)}
            {...(current.totalMegabytes
              ? { value: current.megabytes, max: current.totalMegabytes }
              : {})}
          />
          <Button key="cancel" label={t.cancel} onPress={() => cancelInstall($)} />
        </Box>
      ) : (
        <Box key="install" flexDirection="column">
          <Text weight="semibold">{t.downloadFailed(installName(speech))}</Text>
          <Text>{current.error === 'interrupted' ? t.interrupted : t.checkConnection}</Text>
          {current.error !== 'interrupted' && (
            <Text dimColor size="footnote">
              {current.error}
            </Text>
          )}
          <Box gap={1} flexWrap="wrap">
            <Button
              key="retry"
              label={t.retry}
              onPress={() => installVoice($, current.language, current.voice)}
            />
            <Button key="dismiss" label={t.dismiss} onPress={() => cancelInstall($)} />
          </Box>
        </Box>
      )

    const voiceLabel = (v: Voice) => {
      const name = v.isNative ? v.name : `${v.name}, ${t.accent(v.origin)}`

      if (isInUse(v)) {
        return t.voiceInUse(name)
      }

      return v.isInstalled
        ? t.useVoice(name)
        : t.downloadVoice(name, shown.megabytes, t.license(v.license))
    }

    const checkbox = (key: string, text: string, isOn: boolean, onPress: () => Promise<void>) => (
      <Button key={key} label={`${text}: ${isOn ? t.on : t.off}`} onPress={onPress}>
        <Text>
          {isOn ? ICON.on : ICON.off} {text}
        </Text>
      </Button>
    )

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
      const ready = readyVoice(language)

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
          autoFocus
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
        {install && install.language !== shown.id && installStatus(install)}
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
        {checkbox('session', t.sessionSetting, speech.isEnabled, () =>
          speech.isEnabled ? disable($) : enable($),
        )}
        {checkbox('auto', t.autoSetting, speech.isAuto, () => toggleAuto($))}
        <Text dimColor size="footnote">
          {t.autoNotice}
        </Text>
        {checkbox('interrupt', t.cutByPrompt, speech.isCutByPrompt, () => toggleCutByPrompt($))}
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
        <Box gap={1} flexWrap="wrap">
          <Link href={LINK.model} label={t.modelLicense} />
          <Link href={LINK.addLanguage} label={t.addLanguage} />
        </Box>
      </Box>
    )
  })
}
