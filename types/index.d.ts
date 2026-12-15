export type Voice = { id: string; name: string }

/** The session's state, as the engine prints it after each command. */
export type Speech = {
  isEnabled: boolean
  voice: string
  isAuto: boolean
  voices: Voice[]
  speechLanguage: string
  stateFolder: string
}

declare module 'claude-code' {
  interface PluginState {
    'read-aloud': {
      speech: Speech | null
      isReading: boolean
      /** The desktop app's language, such as `en-US`. */
      locale: string
    }
  }
}
