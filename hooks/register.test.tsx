import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import type { Speech, Voice } from '../types'

const BAND = {
  plugin: 'read-aloud',
  component: 'AbovePrompt',
  requestId: 'above-prompt',
  surface: 'desktop',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 9 },
    view: {},
  },
} as const

const PANE = {
  plugin: 'read-aloud',
  component: 'Pane',
  requestId: 'settings',
  surface: 'desktop',
  props: {
    title: 'Voice settings',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

const file = (name: string, mtimeMs: number) =>
  ({ name, kind: 'file', size: 1, mtimeMs, isLink: false }) as const

const voice = (id: string, origin: string, rest: Partial<Voice> = {}): Voice => ({
  id,
  name: id[0]?.toUpperCase() + id.slice(1),
  origin,
  isNative: false,
  isInstalled: false,
  license: 'CC0',
  source: `https://voices.test/${id}`,
  ...rest,
})

const speechOf = (): Speech => ({
  isEnabled: false,
  current: { language: 'french', voice: 'estelle' },
  isAuto: false,
  isCutByPrompt: true,
  extent: 'full',
  volume: 100,
  languages: [
    {
      id: 'french',
      locale: 'fr',
      name: 'Français',
      voice: 'estelle',
      greeting: 'Bonjour, ici {voice}.',
      enabled: 'La voix est activée.',
      megabytes: 6,
      voices: [
        voice('estelle', 'Français', { isNative: true, isInstalled: true }),
        voice('paul', 'English', { isInstalled: true }),
        voice('jean', 'English', { license: 'CC BY-NC 4.0' }),
      ],
    },
    {
      id: 'german',
      locale: 'de',
      name: 'Deutsch',
      voice: null,
      greeting: 'Hallo, hier spricht {voice}.',
      enabled: 'Die Stimme ist an.',
      megabytes: 225,
      voices: [
        voice('juergen', 'Deutsch', { isNative: true, license: null }),
        voice('paul', 'English'),
      ],
    },
  ],
  install: null,
  stateFolder: '/state',
})

/** Stands for the engine, the desktop app and the transcript. */
function world(on: On, locale: string) {
  const it = {
    clock: mock.clock(on),
    speech: speechOf(),
    opened: [] as string[],
    toasts: [] as string[],
    failure: '',
    isReading: false,
    settingsChange: 1,
    layout: {},
    commands: [] as string[],
    spoken: [] as string[],
  }

  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: 'abc' }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('command.register', () => ({ value: { command: 'read-aloud' } }))
  on('ui.open', (_, e) => {
    it.opened.push(e.id)
    return { value: { isPlaced: true } }
  })
  on('ui.toast', (_, e) => {
    it.toasts.push(e.text)
    return { value: undefined }
  })
  on('env.get', () => ({ value: 'D:\\Personal\\claude-code\\1.0\\claude.exe' }))
  on('fs.read', (_, e) => ({
    value: JSON.stringify({ locale: /^D:.Personal.config\.json$/.test(e.path) ? locale : 'wrong' }),
  }))
  on('fs.list', () => ({
    value: [file('settings.json', it.settingsChange), ...(it.isReading ? [file('b.job', 1)] : [])],
  }))
  on('mcp.call', () => ({
    value: { isError: false, content: [{ type: 'text', text: JSON.stringify(it.layout) }] },
  }))
  on('session.messages', () => ({
    value: [
      { role: 'assistant', text: 'older', toolUses: [] },
      { role: 'assistant', text: 'latest', toolUses: [] },
      { role: 'assistant', text: '', toolUses: [] },
      { role: 'user', text: 'question', toolUses: [] },
    ],
  }))
  on('process.run', (_, e) => {
    const [command = '', value, id = ''] = e.argv.slice(e.argv.indexOf('abc') + 1)
    if (command !== 'status') it.commands.push([command, value, id].filter(Boolean).join(' '))
    if (command === 'enable') it.speech.isEnabled = true
    if (command === 'disable') it.speech.isEnabled = false
    if (command === 'choose') it.speech.current = { language: String(value), voice: id }
    if (command === 'install') {
      it.speech.install = {
        language: String(value),
        voice: id,
        megabytes: 0,
        totalMegabytes: 225,
        error: null,
      }
    }
    if (command === 'cancel') it.speech.install = null
    if (command === 'set' && value === 'auto') it.speech.isAuto = id === 'on'
    if (command === 'set' && value === 'interrupt') it.speech.isCutByPrompt = id === 'on'
    if (command === 'stop') it.isReading = false
    if (command === 'speak') {
      it.isReading = true
      it.spoken.push(String(e.init?.stdin))
    }
    const stdout = it.failure ? '' : JSON.stringify(it.speech)
    const exitCode = it.failure ? 1 : 0
    const stderr = it.failure
    return {
      value: { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false },
    }
  })

  return it
}

test('the controls drive the engine', async ($, on) => {
  const it = world(on, 'fr-FR')
  await $.session.start(START)
  const ui = await $.ui.mount(BAND)

  await ui.press({ key: 'toggle' })
  await ui.press({ key: 'stop' })
  await ui.press({ key: 'play' })
  await ui.press({ key: 'toggle' })

  expect(it.commands).toEqual(['enable', 'speak --force', 'stop', 'speak --force', 'disable'])
  expect(it.spoken).toEqual(['La voix est activée.', 'latest'])
  await ui.unmount()
})

test('stop lights up while any session reads', async ($, on) => {
  const it = world(on, 'fr-FR')
  await $.session.start(START)
  const ui = await $.ui.mount(BAND)
  const isLit = async () => (await ui.find({ type: 'Text', text: '■' }))?.props.dimColor === false

  expect(await isLit()).toBe(false)
  it.isReading = true
  await it.clock.advance(1000)
  expect(await isLit()).toBe(true)
  it.isReading = false
  await it.clock.advance(1000)
  expect(await isLit()).toBe(false)
  await ui.unmount()
})

test('auto shows what is set, here or elsewhere', async ($, on) => {
  const it = world(on, 'en-US')
  await $.session.start(START)
  const ui = await $.ui.mount(BAND)
  const auto = async () => (await ui.find({ key: 'auto' }))?.props.label

  await ui.press({ key: 'auto' })
  expect(await auto()).toBe('Turn the voice off by default')
  expect(it.commands).toEqual(['set auto on'])

  // Another session turns auto off.
  it.speech.isAuto = false
  it.settingsChange = 2
  await it.clock.advance(1000)
  expect(await auto()).toBe('Turn the voice on by default in every session')
  await ui.unmount()
})

test('without a voice, the controls have one chosen', async ($, on) => {
  const it = world(on, 'en-US')
  it.speech.current = null
  await $.session.start(START)
  const ui = await $.ui.mount(BAND)

  await ui.press({ key: 'toggle' })
  await ui.press({ key: 'play' })
  await ui.press({ key: 'settings' })
  expect(it.opened).toEqual(['settings', 'settings', 'settings'])
  expect(it.spoken).toEqual([])
  await ui.unmount()
})

test('an installed voice is used at once, and heard', async ($, on) => {
  const it = world(on, 'en-US')
  await $.session.start(START)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'change-voice' })

  await ui.press({ key: 'voice-paul' })
  expect(it.commands).toEqual(['choose french paul', 'speak --force'])
  expect(it.spoken).toEqual(['Bonjour, ici Paul.'])
  await ui.unmount()
})

test('a voice is downloaded only on request, with its size and license told', async ($, on) => {
  const it = world(on, 'en-US')
  await $.session.start(START)
  const ui = await $.ui.mount(PANE)

  await ui.press({ key: 'change-voice' })
  await ui.select({ key: 'language', value: 'german' })
  expect(it.commands).toEqual([])
  expect((await ui.find({ key: 'voice-juergen' }))?.props.label).toBe(
    'Download Juergen, 225 MB, no license stated',
  )
  expect(await ui.find({ type: 'Link', text: 'no license stated' })).toBeDefined()

  // No license: told first, downloaded on a second click.
  await ui.press({ key: 'voice-juergen' })
  expect(it.commands).toEqual([])
  await ui.press({ key: 'confirm' })
  expect(it.commands).toEqual(['install german juergen'])
  expect(await ui.find({ type: 'Text', text: '0 of 225 MB' })).toBeDefined()

  it.speech.install = { ...it.speech.install!, megabytes: 100 }
  await it.clock.advance(1000)
  expect(await ui.find({ type: 'Text', text: '100 of 225 MB' })).toBeDefined()

  it.speech.install = { ...it.speech.install!, error: 'no network' }
  await it.clock.advance(1000)
  expect(await ui.find({ key: 'cancel' })).toBeUndefined()
  expect(it.toasts).toEqual(['Juergen could not be downloaded'])
  await ui.press({ key: 'dismiss' })
  expect(it.speech.install).toBe(null)
  await ui.unmount()
})

test('the first voice speaks and is turned on once downloaded', async ($, on) => {
  const it = world(on, 'de-DE')
  it.speech.current = null
  it.speech.languages[1]!.voices[0]!.license = 'CC0'
  await $.session.start(START)
  const bar = await $.ui.mount(BAND)
  await bar.press({ key: 'settings' })
  const pane = await $.ui.mount(PANE)

  // The list opens by itself, on the app's language.
  expect((await pane.find({ key: 'language' }))?.props.value).toBe('german')
  await pane.press({ key: 'voice-juergen' })
  it.speech.install = { ...it.speech.install!, megabytes: 90 }
  await it.clock.advance(1000)
  expect((await bar.find({ key: 'settings' }))?.text).toContain('↓ 40%')
  // No second download meanwhile.
  expect(await pane.find({ key: 'voice-paul' })).toBeUndefined()

  it.speech.install = null
  it.speech.current = { language: 'german', voice: 'juergen' }
  await it.clock.advance(1000)
  await it.clock.advance(1000)
  expect(it.commands).toEqual(['install german juergen', 'enable', 'speak --force'])
  expect(it.spoken).toEqual(['Hallo, hier spricht Juergen.'])
  expect(it.toasts).toEqual(['Juergen is ready'])
  await pane.unmount()
  await bar.unmount()
})

test('a language resumes with its last voice', async ($, on) => {
  const it = world(on, 'en-US')
  it.speech.current = { language: 'german', voice: 'juergen' }
  it.speech.languages[0]!.voice = 'paul'
  await $.session.start(START)
  const ui = await $.ui.mount(PANE)

  await ui.press({ key: 'change-voice' })
  await ui.select({ key: 'language', value: 'french' })
  expect(it.commands[0]).toBe('choose french paul')
  await ui.unmount()
})

test('a failing engine says why, and can be tried again', async ($, on) => {
  const it = world(on, 'en-US')
  it.failure = 'catalog.json: wrong'
  await $.session.start(START)
  const ui = await $.ui.mount(BAND)

  expect(
    await ui.find({ type: 'Text', text: 'The voice is unavailable (catalog.json: wrong)' }),
  ).toBeDefined()
  it.failure = ''
  await ui.press({ key: 'retry' })
  expect(await ui.find({ key: 'toggle' })).toBeDefined()
  await ui.unmount()
})

test('a long list of voices is shown on request', async ($, on) => {
  const it = world(on, 'en-US')
  it.speech.languages[0]!.voices.push(
    ...['anna', 'charles', 'eve', 'mary'].map(id => voice(id, 'English')),
  )
  await $.session.start(START)
  const ui = await $.ui.mount(PANE)

  await ui.press({ key: 'change-voice' })
  expect(await ui.find({ type: 'Link', text: 'CC BY-NC 4.0, non-commercial' })).toBeDefined()
  expect(await ui.find({ key: 'voice-mary' })).toBeUndefined()
  await ui.press({ key: 'all-voices' })
  expect(await ui.find({ key: 'voice-mary' })).toBeDefined()
  await ui.press({ key: 'back' })
  expect(await ui.find({ key: 'change-voice' })).toBeDefined()
  await ui.unmount()
})

test('the home screen sets how it reads', async ($, on) => {
  const it = world(on, 'fr-FR')
  await $.session.start(START)
  const ui = await $.ui.mount(PANE)

  await ui.press({ key: 'hear' })
  await ui.press({ key: 'extent-opening' })
  await ui.press({ key: 'volume-50' })
  await ui.press({ key: 'session' })
  expect(it.commands).toEqual([
    'choose french estelle',
    'speak --force',
    'set extent opening',
    'set volume 50',
    'enable',
    'speak --force',
  ])
  await ui.unmount()
})

test('a message cuts the reading, unless the settings say not to', async ($, on) => {
  const it = world(on, 'en-US')
  on('prompt.submit', (_, e) => ({ text: e.text }))
  await $.session.start(START)
  const ui = await $.ui.mount(PANE)
  const submitWhileReading = async () => {
    it.isReading = true
    await it.clock.advance(1000)
    await $.prompt.submit({ text: 'hi', wait: false, origin: { kind: 'composer' } })
  }

  await submitWhileReading()
  await ui.press({ key: 'interrupt' })
  await submitWhileReading()
  expect(it.commands).toEqual(['stop --own', 'set interrupt off'])
  await ui.unmount()
})

for (const [locale, label] of [
  ['fr-FR', 'Arrêter la lecture'],
  ['en-US', 'Stop reading'],
  ['de-DE', 'Stop reading'],
] as const) {
  test(`the interface follows the app's language: ${locale}`, async ($, on) => {
    world(on, locale)
    await $.session.start(START)
    const ui = await $.ui.mount(BAND)
    expect((await ui.find({ key: 'stop' }))?.props.label).toBe(label)
    await ui.unmount()
  })
}

test('only the session on screen is read aloud', async ($, on) => {
  const it = world(on, 'fr-FR')
  it.speech.isEnabled = true
  await $.session.start(START)
  const finish = (answer: string, agentId?: string) =>
    $.turn.complete({
      answer,
      durationMs: 1,
      isAborted: false,
      turnId: answer,
      reason: 'answer',
      ...(agentId ? { agentId } : {}),
    })
  const pane = (focused: boolean) => ({
    main_window: { panes: [{ is_this_session: true, focused }] },
    this_session: { on_screen: true },
  })

  it.layout = pane(true)
  await finish('shown')
  await finish('subagent', 'a1')
  it.layout = pane(false)
  await finish('other pane focused')
  it.layout = { main_window: { panes: [] }, this_session: { on_screen: false } }
  await finish('hidden')
  expect(it.spoken).toEqual(['shown'])
})

test('/read-aloud does what the controls do', async ($, on) => {
  const it = world(on, 'en-US')
  await $.session.start(START)
  const command = (args: string) =>
    $.command.run({
      command: 'read-aloud',
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 80 },
    })

  await command('settings')
  await command('nonsense')
  expect((await command('auto'))?.text).toContain('Voice off here, Estelle, auto on.')
  expect(it.opened).toEqual(['settings'])
  expect(it.commands).toEqual(['set auto on'])
})
