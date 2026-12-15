import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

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

const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

const file = (name: string, mtimeMs: number) =>
  ({ name, kind: 'file', size: 1, mtimeMs, isLink: false }) as const

/** Stands for the engine, the desktop app and the transcript. */
function world(on: On, locale: string) {
  const it = {
    clock: mock.clock(on),
    speech: {
      isEnabled: false,
      voice: 'estelle',
      isAuto: false,
      voices: [
        { id: 'estelle', name: 'Estelle' },
        { id: 'paul', name: 'Paul' },
      ],
      speechLanguage: 'french',
      stateFolder: '/state',
    },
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
    const [command = '', value] = e.argv.slice(e.argv.indexOf('abc') + 1)
    if (command !== 'status') it.commands.push([command, value].filter(Boolean).join(' '))
    if (command === 'enable') it.speech.isEnabled = true
    if (command === 'disable') it.speech.isEnabled = false
    if (command === 'voice') it.speech.voice = String(value)
    if (command === 'auto') it.speech.isAuto = value === 'on'
    if (command === 'stop') it.isReading = false
    if (command === 'speak') {
      it.isReading = true
      it.spoken.push(String(e.init?.stdin))
    }
    const stdout = JSON.stringify(it.speech)
    return {
      value: { exitCode: 0, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false },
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

  expect(it.commands).toEqual(['enable', 'speak', 'stop', 'speak --force', 'disable'])
  expect(it.spoken).toEqual(['La voix est activée dans cette session.', 'latest'])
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

test('the voice and auto show what is set, here or elsewhere', async ($, on) => {
  const it = world(on, 'en-US')
  await $.session.start(START)
  const ui = await $.ui.mount(BAND)
  const auto = async () => (await ui.find({ key: 'auto' }))?.props.label

  await ui.select({ key: 'voice', value: 'paul' })
  expect((await ui.find({ key: 'voice' }))?.props.value).toBe('paul')
  await ui.press({ key: 'auto' })
  expect(await auto()).toBe('Let only the chosen sessions speak')
  expect(it.commands).toEqual(['voice paul', 'speak', 'auto on'])

  // Another session turns auto off.
  it.speech.isAuto = false
  it.settingsChange = 2
  await it.clock.advance(1000)
  expect(await auto()).toBe('Let every session speak')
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

  await command('paul')
  await command('nonsense')
  expect((await command('auto'))?.text).toContain('Voice off here, Paul, auto on.')
  expect(it.commands).toEqual(['voice paul', 'speak', 'auto on'])
})
