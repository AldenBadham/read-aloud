type Spoken = { enabled: string; voiceSample: (name: string) => string }

/**
 * What the voice itself says, by the language the model speaks: it would
 * mispronounce the interface's language when the two differ.
 */
export const spokenIn: Record<string, Spoken | undefined> = {
  french: {
    enabled: 'La voix est activée dans cette session.',
    voiceSample: name => `Bonjour, ici ${name}.`,
  },
}
