import { expect, test } from 'claude-code/testing'

import { PANE, SURFACES, host, run, say, start } from './host'

// Control characters in discovered paths never reach Text.
const CTRL = /[\x00-\x1f\x7f-\x9f]/
const BAD = '/proj/docs/we\x1b[31mird\x07.md'
const CLEAN = 'we[31mird.md'

const withBad = async ($: Parameters<Parameters<typeof test>[1]>[0], on: Parameters<Parameters<typeof test>[1]>[1]) => {
  const session = host(on, [])
  session.disk[BAD] = '# Weird'
  await start($)
  await say($, session, '', [{ name: 'Read', input: { file_path: BAD } }])
}

test('list view shows a path without control characters', async ($, on) => {
  await withBad($, on)
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface })
    const labels = (await ui.findAll({ type: 'Button' })).map(b => String(b.props.label))
    const texts = (await ui.findAll({ type: 'Text' })).map(t => JSON.stringify(t.props))

    expect(labels).toEqual([CLEAN])
    expect(labels.join('')).not.toMatch(CTRL)
    expect(texts.join('')).not.toMatch(/\\u001b|\\u0007|\x1b|\x07/)
    await ui.unmount()
  }
})

test('the open file header shows a path without control characters', async ($, on) => {
  await withBad($, on)
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface })
    await ui.press({ key: 'file-0' })

    expect(await ui.find({ type: 'Text', text: `docs/${CLEAN}` })).toBeDefined()
    expect(JSON.stringify(await ui.findAll({ type: 'Text' }))).not.toMatch(/\\u001b|\\u0007|\x1b|\x07/)
    await ui.press({ key: 'files' })
    await ui.unmount()
  }
})

test('the /md-view reply shows a path without control characters', async ($, on) => {
  const session = host(on, [])
  session.disk[BAD] = '# Weird'
  await start($)
  const r = (await run($, BAD)) as { text: string }

  expect(r.text).toContain(CLEAN)
  expect(r.text).not.toMatch(CTRL)
})
