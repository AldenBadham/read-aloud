import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Speech } from '../types'

// The session's state. Only this file touches it; a drawing that reads a value
// is redrawn when it changes.

const speech = atom({ plugin: 'read-aloud', key: 'speech' } as const, null, {
  shape: 'speech-2',
})
const isReading = atom({ plugin: 'read-aloud', key: 'isReading' } as const, false)
const shownLanguage = atom({ plugin: 'read-aloud', key: 'shownLanguage' } as const, null)
const areAllVoicesShown = atom(
  { plugin: 'read-aloud', key: 'areAllVoicesShown' } as const,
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
}

export async function getAreAllVoicesShown($: EngineInterface): Promise<boolean> {
  return read($, areAllVoicesShown)
}

export async function showAllVoices($: EngineInterface): Promise<void> {
  await update($, areAllVoicesShown, () => true)
}
