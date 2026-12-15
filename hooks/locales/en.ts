export const en = {
  enable: 'Turn the voice on',
  disable: 'Turn the voice off',
  play: 'Read the last message aloud',
  stop: 'Stop reading',
  enableAuto: 'Let every session speak',
  disableAuto: 'Let only the chosen sessions speak',

  commandDescription: 'Read answers aloud: on, off, play, stop, auto or a voice',
  commandHelp: (command: string, voices: string) =>
    `Commands: /${command} on, off, play, stop, auto, ${voices}.`,
  status: (isEnabled: boolean, voice: string, isAuto: boolean) =>
    `Voice ${isEnabled ? 'on' : 'off'} here, ${voice}, auto ${isAuto ? 'on' : 'off'}.`,

  nothingToRead: 'No message to read',
  engineFailed: (reason: string) => `The voice command failed (${reason})`,
  windowUnknown: (reason: string) =>
    `Cannot tell which session is shown, nothing is read (${reason})`,
  trackingStopped: (reason: string) => `No longer following the reading (${reason})`,
}
