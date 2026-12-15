import type { EngineInterface } from 'claude-code'

import type { Speech } from '../types'
import { messages } from './locales'
import { getSpeech, setFailure, setIsReading, setSpeech } from './state'

const COMMAND_TIMEOUT_MS = 5000

// The plugin's options: set once by register, which every load runs first.
const config = { python: '', dataFolder: '' }

export function configure(python: string, dataFolder: string): void {
  config.python = python
  config.dataFolder = dataFolder
}

/**
 * Runs one command of the Python engine and keeps the state it answers.
 * A failure is told, never thrown: the voice must not hold back a prompt.
 */
export async function run($: EngineInterface, args: string[], stdin?: string): Promise<void> {
  try {
    const session = await $.session.id()
    const { exitCode, stdout, stderr } = await $.process.run(
      [
        config.python, '-I', '-B', `${$.plugin.root}/engine`,
        '--data', config.dataFolder, '--session', session, ...args,
      ],
      { timeoutMs: COMMAND_TIMEOUT_MS, ...(stdin === undefined ? {} : { stdin }) },
    )

    if (exitCode !== 0) {
      throw new Error(stderr.trim().slice(-120))
    }

    const answer = JSON.parse(stdout) as Speech
    await setSpeech($, answer)
    await setFailure($, null)
    await checkReading($)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    await setFailure($, reason)
    $.ui.toast((await messages($)).engineFailed(reason))
  }
}

/**
 * Looks at the engine's state folder: a .job file is a reading under way, in
 * any session. Answers a mark that changes with the shared settings.
 */
export async function checkReading($: EngineInterface): Promise<string> {
  const current = await getSpeech($)

  if (current === null) {
    return ''
  }

  const files = await $.fs.list(current.stateFolder)
  await setIsReading($, files.some(f => f.name.endsWith('.job')))

  return files
    .filter(f => f.name === 'settings.json' || f.name === 'install.json')
    .map(f => `${f.name} ${f.mtimeMs}`)
    .join()
}
