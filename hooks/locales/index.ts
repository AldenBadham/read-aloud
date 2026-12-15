import type { EngineInterface } from 'claude-code'

import { getLocale, setLocale } from '../state'
import { en } from './en'
import { fr } from './fr'

/** English is the reference and the fallback: a language missing a text does not compile. */
export type Messages = typeof en

const languages: Record<string, Messages | undefined> = { en, fr }

/** The interface texts, in the desktop app's language. */
export async function messages($: EngineInterface): Promise<Messages> {
  const [language = ''] = (await getLocale($)).toLowerCase().split('-')

  return languages[language] ?? en
}

/** Takes the language from the desktop app's settings, or keeps the last one known. */
export async function loadLocale($: EngineInterface): Promise<void> {
  try {
    // The app keeps its own copy of Claude Code in its data folder, beside its
    // settings: this finds the right profile when several are installed.
    const executable = (await $.env.get('CLAUDE_CODE_EXECPATH')) ?? ''
    const [appFolder = ''] = executable.split(/[\\/]claude-code[\\/]/)
    const settings = JSON.parse(await $.fs.read(`${appFolder}/config.json`)) as {
      locale?: unknown
    }

    if (typeof settings.locale === 'string') {
      await setLocale($, settings.locale)
    }
  } catch {
    // No desktop settings to read (a terminal session elsewhere): English.
  }
}
