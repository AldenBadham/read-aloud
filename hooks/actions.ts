import type { EngineInterface } from 'claude-code'

import type { Extent } from '../types'
import { run } from './engine'
import { messages } from './locales'
import { openSettings } from './pane'
import { getIsReading, getRequested, getSpeech, setConfirmedVoice, setRequested } from './state'
import { currentDownload, currentLanguage, currentVoice, installName } from './voices'

// What the person can do, from the controls, the settings and the command.

/** Turns the voice on here; without a voice yet, has one chosen first. */
export async function enable($: EngineInterface): Promise<void> {
  await run($, ['enable'])
  const speech = await getSpeech($)
  const language = speech && currentLanguage(speech)
  await (language ? say($, language.enabled) : openSettings($))
}

export async function disable($: EngineInterface): Promise<void> {
  await run($, ['disable'])
}

export async function stop($: EngineInterface): Promise<void> {
  await run($, ['stop'])
}

/** Reads Claude's last message, even while the voice is off. */
export async function replay($: EngineInterface): Promise<void> {
  if (!(await getSpeech($))?.current) {
    return openSettings($)
  }

  const transcript = await $.session.messages()
  const last = transcript.filter(m => m.role === 'assistant' && m.text.trim()).at(-1)

  if (last === undefined) {
    $.ui.toast((await messages($)).nothingToRead)
    return
  }

  await say($, last.text)
}

/** Takes an installed voice, which introduces itself. */
export async function chooseVoice($: EngineInterface, language: string, id: string): Promise<void> {
  await run($, ['choose', language, id])
  await introduce($)
}

/** Downloads a voice; the engine takes it once it is there, then followInstall tells. */
export async function installVoice($: EngineInterface, language: string, id: string): Promise<void> {
  const isFirst = !(await getSpeech($))?.current
  await setConfirmedVoice($, null)
  await setRequested($, { language, voice: id, isFirst })
  await run($, ['install', language, id])
}

/**
 * Tells how the download this session asked for ended. The voice introduces
 * itself; the very first one is also turned on here, as that is what it is for.
 */
export async function followInstall($: EngineInterface): Promise<void> {
  const requested = await getRequested($)
  const speech = await getSpeech($)

  if (requested === null || speech === null || currentDownload(speech)) {
    return
  }

  await setRequested($, null)
  const t = await messages($)
  const { current } = speech

  if (speech.install) {
    $.ui.toast(t.downloadFailed(installName(speech)))
  } else if (current?.language === requested.language && current.voice === requested.voice) {
    $.ui.toast(t.voiceReady(currentVoice(speech)?.name ?? ''))

    if (requested.isFirst) {
      await run($, ['enable'])
    }

    await introduce($)
  }
}

/** Ends the download, or puts away the failed one. */
export async function cancelInstall($: EngineInterface): Promise<void> {
  await run($, ['cancel'])
}

export async function toggleAuto($: EngineInterface): Promise<void> {
  await run($, ['set', 'auto', (await getSpeech($))?.isAuto ? 'off' : 'on'])
}

export async function toggleCutByPrompt($: EngineInterface): Promise<void> {
  await run($, ['set', 'interrupt', (await getSpeech($))?.isCutByPrompt ? 'off' : 'on'])
}

export async function setExtent($: EngineInterface, extent: Extent): Promise<void> {
  await run($, ['set', 'extent', extent])
}

export async function setVolume($: EngineInterface, percent: number): Promise<void> {
  await run($, ['set', 'volume', String(percent)])

  // A reading under way takes the new volume by itself.
  if (!(await getIsReading($))) {
    await introduce($)
  }
}

/** Has the voice in use say its name. */
async function introduce($: EngineInterface): Promise<void> {
  const speech = await getSpeech($)
  const voice = speech && currentVoice(speech)

  if (speech && voice) {
    await say($, (currentLanguage(speech)?.greeting ?? '').replace('{voice}', voice.name))
  }
}

async function say($: EngineInterface, text: string): Promise<void> {
  await run($, ['speak', '--force'], text)
}
