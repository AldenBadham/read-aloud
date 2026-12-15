export const en = {
  enable: 'Turn the voice on',
  disable: 'Turn the voice off',
  play: 'Read the last message aloud',
  stop: 'Stop reading',
  enableAuto: 'Let every session speak',
  disableAuto: 'Let only the chosen sessions speak',
  openSettings: (voice?: string) => (voice ? `Voice settings (${voice})` : 'Choose a voice'),
  chooseVoice: 'Choose a voice',

  settings: 'Voice settings',
  voice: 'Voice',
  language: 'Language',
  accent: (language: string) => `accent: ${language}`,
  size: (megabytes: number) => `${megabytes} MB`,
  license: (license: string | null) => {
    if (license === null) {
      return 'no license stated'
    }

    return license.includes('NC') ? `${license}, non-commercial` : license
  },
  voiceInUse: (name: string) => `${name}, in use: hear it again`,
  useVoice: (name: string) => `Use ${name}`,
  downloadVoice: (name: string, megabytes: number | null) =>
    `Download ${name}${megabytes ? ` (${megabytes} MB)` : ''} and use it`,
  showAllVoices: (count: number) => `Show more voices, with an accent (${count})`,
  stillInUse: (language: string, voice: string) =>
    `Answers are still read in ${language} by ${voice}, until you download a voice here.`,
  firstVoice: (megabytes: number | null) =>
    `Pick a voice to download it${megabytes ? ` (${megabytes} MB)` : ''}. It then works offline.`,
  downloading: (name: string) => `Downloading ${name}`,
  received: (megabytes: number, total: number | null) =>
    total ? `${Math.min(megabytes, total)} of ${total} MB` : `${megabytes} MB`,
  downloadFailed: (name: string) => `${name} could not be downloaded`,
  cancel: 'Cancel',
  retry: 'Try again',
  dismiss: 'Dismiss',

  reading: 'Reading',
  autoSetting: 'Read the answers of every session',
  cutByPrompt: 'Stop reading when I send a message',
  extent: 'Read automatically',
  extentFull: 'The whole answer',
  extentOpening: 'Its first paragraph',
  volume: 'Volume',
  licenseNotice:
    'The voices are not part of this mod: each one is downloaded from its author and keeps its own license.',
  modelLicense: 'Model: Pocket TTS, CC BY 4.0',
  addLanguage: 'Add a language',

  commandDescription: 'Read answers aloud: on, off, play, stop, auto or settings',
  commandHelp: (command: string) => `Commands: /${command} on, off, play, stop, auto, settings.`,
  status: (isEnabled: boolean, voice: string, isAuto: boolean) =>
    `Voice ${isEnabled ? 'on' : 'off'} here, ${voice}, auto ${isAuto ? 'on' : 'off'}.`,

  nothingToRead: 'No message to read',
  engineFailed: (reason: string) => `The voice command failed (${reason})`,
  windowUnknown: (reason: string) =>
    `Cannot tell which session is shown, nothing is read (${reason})`,
  trackingStopped: (reason: string) => `No longer following the reading (${reason})`,
}
