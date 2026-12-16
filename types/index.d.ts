export type Voice = {
  id: string
  name: string
  /** The speaker's own language, by its name: elsewhere, an accent is heard. */
  origin: string
  isNative: boolean
  isInstalled: boolean
  /** Absent when its author states none. */
  license: string | null
  source: string
}

export type Language = {
  id: string
  /** Its ISO code, such as `fr`. */
  locale: string
  name: string
  /** What its voices say, in it; `{voice}` stands for the voice's name. */
  greeting: string
  enabled: string
  /** What one more voice downloads; absent when not known beforehand. */
  megabytes: number | null
  /** The voice last used in it. */
  voice: string | null
  voices: Voice[]
}

export type Extent = 'full' | 'opening'

/** The session's state, as the engine prints it after each command. */
export type Speech = {
  isEnabled: boolean
  /** Absent until an installed voice is chosen. */
  current: { language: string; voice: string } | null
  isAuto: boolean
  isCutByPrompt: boolean
  extent: Extent
  volume: number
  languages: Language[]
  /** The download under way, or the one that failed. */
  install: {
    language: string
    voice: string
    /** Received so far. */
    megabytes: number
    /** To receive in all; absent when not known beforehand. */
    totalMegabytes: number | null
    error: string | null
  } | null
  stateFolder: string
}

declare module 'claude-code' {
  interface PluginState {
    'read-aloud': {
      speech: Shaped<Speech | null>
      /** Why the engine gives no state, when it fails. */
      failure: string | null
      isReading: boolean
      /** The download this session asked for, until it ends. */
      requested: Shaped<{ language: string; voice: string; isFirst: boolean } | null>
      /** The desktop app's language, such as `en-US`. */
      locale: string
      /** The language whose voices the settings show; absent, the one in use. */
      shownLanguage: string | null
      areAllVoicesShown: boolean
      /** The settings show the list of voices, not their home screen. */
      isVoiceListShown: boolean
      /** The voice whose license is told before its download. */
      confirmedVoice: string | null
    }
  }
}
