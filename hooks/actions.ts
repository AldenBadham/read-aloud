import type { EngineInterface } from 'claude-code'

import { run } from './engine'
import { messages } from './locales'
import { spokenIn } from './locales/spoken'
import { getSpeech } from './state'

// What the person can do, from the controls as from the command.

export async function enable($: EngineInterface): Promise<void> {
  await run($, ['enable'])
  const current = await getSpeech($)
  await speak($, spokenIn[current?.speechLanguage ?? '']?.enabled ?? '')
}

export async function disable($: EngineInterface): Promise<void> {
  await run($, ['disable'])
}

export async function stop($: EngineInterface): Promise<void> {
  await run($, ['stop'])
}

export async function setVoice($: EngineInterface, id: string): Promise<void> {
  await run($, ['voice', id])
  const current = await getSpeech($)
  const name = current?.voices.find(v => v.id === id)?.name ?? id
  await speak($, spokenIn[current?.speechLanguage ?? '']?.voiceSample(name) ?? '')
}

export async function toggleAuto($: EngineInterface): Promise<void> {
  const isAuto = (await getSpeech($))?.isAuto === true
  await run($, ['auto', isAuto ? 'off' : 'on'])
}

/** Reads a text if the voice is on in this session. */
export async function speak($: EngineInterface, text: string): Promise<void> {
  await run($, ['speak'], text)
}

/** Reads Claude's last message, even while the voice is off. */
export async function replay($: EngineInterface): Promise<void> {
  const transcript = await $.session.messages()
  const last = transcript.filter(m => m.role === 'assistant' && m.text.trim()).at(-1)

  if (last === undefined) {
    $.ui.toast((await messages($)).nothingToRead)
    return
  }

  await run($, ['speak', '--force'], last.text)
}
