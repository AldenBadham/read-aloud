import type { Download } from '../voices'

export const en = {
  enable: 'Turn the voice on',
  disable: 'Turn the voice off',
  play: 'Read the last message aloud',
  stop: 'Stop reading',
  enableAuto: 'Turn the voice on by default in every session',
  disableAuto: 'Turn the voice off by default',
  openSettings: (voice: string | undefined, download: Download | null) => {
    if (download) {
      return `Voice settings, downloading ${download.name}`
    }

    return voice ? `Voice settings (${voice})` : 'Choose a voice'
  },
  percent: (percent: number | null) => (percent === null ? '…' : `${percent}%`),
  chooseVoice: 'Choose a voice',

  settings: 'Voice settings',
  language: 'Language',
  noVoice: 'No voice yet',
  native: 'native voice',
  hear: (name: string) => `Hear ${name}`,
  hearShort: 'Listen',
  changeVoice: 'Change voice',
  back: 'Back',
  onThisComputer: 'On this computer',
  toDownload: 'To download',
  inUse: 'in use',
  use: 'Use',
  download: 'Download',
  accent: (language: string) => `accent: ${language}`,
  size: (megabytes: number) => `${megabytes} MB`,
  license: (license: string | null) => {
    if (license === null) {
      return 'no license stated'
    }

    return license.includes('NC') ? `${license}, non-commercial` : license
  },
  useVoice: (name: string) => `Use ${name}`,
  downloadVoice: (name: string, megabytes: number | null, license: string) =>
    `Download ${name}${megabytes ? `, ${megabytes} MB` : ''}, ${license}`,
  licenseUnknown: 'Its author states no license. Check its source before any use beyond your own.',
  licenseNonCommercial: 'This voice is for non-commercial use only.',
  confirmDownload: (megabytes: number | null) =>
    megabytes ? `Download (${megabytes} MB)` : 'Download',
  showAllVoices: (count: number) => `Show ${count} more`,
  stillInUse: (language: string, voice: string) =>
    `Answers are still read in ${language} by ${voice}, until you download a voice here.`,
  firstVoice: (megabytes: number | null) =>
    `Pick a voice to download it${megabytes ? ` (${megabytes} MB)` : ''}. It then works offline, and is turned on here.`,
  downloading: (name: string) => `Downloading ${name}`,
  received: (megabytes: number, total: number | null) =>
    total ? `${Math.min(megabytes, total)} of ${total} MB` : `${megabytes} MB`,
  downloadFailed: (name: string) => `${name} could not be downloaded`,
  voiceReady: (name: string) => `${name} is ready`,
  interrupted: 'The download was interrupted.',
  checkConnection: 'Check your connection, then try again.',
  cancel: 'Cancel',
  retry: 'Try again',
  dismiss: 'Dismiss',

  on: 'on',
  off: 'off',
  sessionSetting: 'Read this session',
  autoSetting: 'Read every session by default',
  autoNotice: 'Only the session on screen is read aloud.',
  cutByPrompt: 'Stop when I send a message',
  extent: 'Part to read',
  extents: { full: 'All', opening: 'Start' },
  chosen: 'chosen',
  volume: 'Volume',
  licenseNotice:
    'The voices are not part of this mod: each one is downloaded from its author and keeps its own license.',
  licenses: 'Licenses',
  addLanguage: 'Add a language',

  commandDescription: 'Read answers aloud: on, off, play, stop, auto or settings',
  commandHelp: (command: string) => `Commands: /${command} on, off, play, stop, auto, settings.`,
  status: (isEnabled: boolean, voice: string, isAuto: boolean) =>
    `Voice ${isEnabled ? 'on' : 'off'} here, ${voice}, auto ${isAuto ? 'on' : 'off'}.`,

  nothingToRead: 'No message to read',
  engineFailed: (reason: string) => `The voice is unavailable (${reason})`,
  windowUnknown: (reason: string) =>
    `Cannot tell which session is shown, nothing is read (${reason})`,
  trackingStopped: (reason: string) => `No longer following the reading (${reason})`,
}
