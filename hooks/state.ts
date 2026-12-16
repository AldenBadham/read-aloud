import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Speech } from '../types'

// The session's state. Only this file touches it; a drawing that reads a value
// is redrawn when it changes.

const speech = atom({ plugin: 'read-aloud', key: 'speech' } as const, null, {
  shape: 'speech-3',
})
const failure = atom({ plugin: 'read-aloud', key: 'failure' } as const, null)
const requested = atom({ plugin: 'read-aloud', key: 'requested' } as const, null, {
  shape: 'requested-1',
})
const confirmedVoice = atom({ plugin: 'read-aloud', key: 'confirmedVoice' } as const, null)
const isReading = atom({ plugin: 'read-aloud', key: 'isReading' } as const, false)
const shownLanguage = atom({ plugin: 'read-aloud', key: 'shownLanguage' } as const, null)
const areAllVoicesShown = atom(
  { plugin: 'read-aloud', key: 'areAllVoicesShown' } as const,
  false,
)
const isVoiceListShown = atom(
  { plugin: 'read-aloud', key: 'isVoiceListShown' } as const,
  false,
)
const locale = atom({ plugin: 'read-aloud', key: 'locale' } as const, 'en')

export async function getSpeech($: EngineInterface): Promise<Speech | null> {
  return read($, speech)
}

export async function setSpeech($: EngineInterface, value: Speech): Promise<void> {
  await update($, speech, () => value)
}

export async function getIsReading($: EngineInterface): Promise<boolean> {
  return read($, isReading)
}

export async function setIsReading($: EngineInterface, value: boolean): Promise<void> {
  // Asked every second: write only a change, as each write redraws.
  if (value !== (await read($, isReading))) {
    await update($, isReading, () => value)
  }
}

export async function getLocale($: EngineInterface): Promise<string> {
  return read($, locale)
}

export async function setLocale($: EngineInterface, value: string): Promise<void> {
  await update($, locale, () => value)
}

export async function getShownLanguage($: EngineInterface): Promise<string | null> {
  return read($, shownLanguage)
}

/** Shows a language's voices in the settings, the main ones first. */
export async function showLanguage($: EngineInterface, id: string | null): Promise<void> {
  await update($, shownLanguage, () => id)
  await update($, areAllVoicesShown, () => false)
  await update($, confirmedVoice, () => null)
}

export async function getIsVoiceListShown($: EngineInterface): Promise<boolean> {
  return read($, isVoiceListShown)
}

/** Shows the list of voices, or the settings' home screen. */
export async function showVoiceList($: EngineInterface, isShown: boolean): Promise<void> {
  await showLanguage($, null)
  await update($, isVoiceListShown, () => isShown)
}

export async function getAreAllVoicesShown($: EngineInterface): Promise<boolean> {
  return read($, areAllVoicesShown)
}

export async function showAllVoices($: EngineInterface): Promise<void> {
  await update($, areAllVoicesShown, () => true)
}

export async function getFailure($: EngineInterface): Promise<string | null> {
  return read($, failure)
}

export async function setFailure($: EngineInterface, reason: string | null): Promise<void> {
  if (reason !== (await read($, failure))) {
    await update($, failure, () => reason)
  }
}

export type Request = { language: string; voice: string; isFirst: boolean }

export async function getRequested($: EngineInterface): Promise<Request | null> {
  return read($, requested)
}

export async function setRequested($: EngineInterface, value: Request | null): Promise<void> {
  await update($, requested, () => value)
}

export async function getConfirmedVoice($: EngineInterface): Promise<string | null> {
  return read($, confirmedVoice)
}

export async function setConfirmedVoice($: EngineInterface, id: string | null): Promise<void> {
  await update($, confirmedVoice, () => id)
}
