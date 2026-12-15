import type { Language, Speech, Voice } from '../types'

export function currentLanguage(speech: Speech): Language | undefined {
  return speech.languages.find(l => l.id === speech.current?.language)
}

export function currentVoice(speech: Speech): Voice | undefined {
  return currentLanguage(speech)?.voices.find(v => v.id === speech.current?.voice)
}

/** The language to show first: the one in use, else the app's. */
export function suggestedLanguage(speech: Speech, locale: string): Language | undefined {
  const [code] = locale.toLowerCase().split('-')

  return (
    currentLanguage(speech) ?? speech.languages.find(l => l.locale === code) ?? speech.languages[0]
  )
}

/** The voice a language resumes with: its last one, else any that is installed. */
export function readyVoice(language: Language): Voice | undefined {
  const installed = language.voices.filter(v => v.isInstalled)

  return installed.find(v => v.id === language.voice) ?? installed[0]
}

/** Whether its license calls for care before any use beyond one's own. */
export function isRestricted(voice: Voice): boolean {
  return voice.license === null || voice.license.includes('NC')
}

export type Download = { name: string; percent: number | null }

/** The download under way, if any. */
export function currentDownload(speech: Speech): Download | null {
  const { install } = speech

  if (install === null || install.error !== null) {
    return null
  }

  const { megabytes, totalMegabytes: total } = install

  return {
    name: installName(speech),
    percent: total ? Math.min(100, Math.round((100 * megabytes) / total)) : null,
  }
}

/** The name of the voice the download is for, whether it goes on or failed. */
export function installName(speech: Speech): string {
  const language = speech.languages.find(l => l.id === speech.install?.language)

  return language?.voices.find(v => v.id === speech.install?.voice)?.name ?? ''
}
