import type { EngineInterface } from 'claude-code'

type Layout = {
  main_window?: { panes?: { is_this_session?: boolean; focused?: boolean }[] }
  this_session?: { on_screen?: boolean }
}

/** Whether the person is looking at this session; in a split view, the focused pane alone. */
export async function isSessionShown($: EngineInterface): Promise<boolean> {
  const { content, isError } = await $.mcp.call('ccd_window', 'get_window_layout')
  const text = content.find(block => block.type === 'text')?.text

  if (isError || text === undefined) {
    throw new Error('get_window_layout')
  }

  const layout = JSON.parse(text) as Layout
  const pane = layout.main_window?.panes?.find(p => p.is_this_session)

  return layout.this_session?.on_screen === true && pane?.focused !== false
}
