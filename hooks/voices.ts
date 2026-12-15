import type { Language, Speech, Voice } from '../types'

export function currentLanguage(speech: Speech): Language | undefined {
  return speech.languages.find(l => l.id === speech.current?.language)
}

export function currentVoice(speech: Speech): Voice | undefined {
  return currentLanguage(speech)?.voices.find(v => v.id === speech.current?.voice)
}
