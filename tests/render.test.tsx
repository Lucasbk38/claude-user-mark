import { expect, test } from 'claude-code/testing'

const STARSHIP = `format = """
[](fg:dir)\\
[ x ](bg:dir)\\
"""
palette = "orange"

[palettes.orange]
dir     = "208"
git-fg  = "#f5c36a"

[palettes.blue]
git-fg  = "#769ff0"
`
const GHOSTTY = 'theme = "0x96f"\nconfig-file = ?auto/theme.ghostty\n'
const CARBONFOX = 'palette = 4=#78a9ff\nbackground = #161616\n'

// The engine beneath: a home folder holding the files named in `files`.
const engine = (on: any, files: Record<string, string>, dark = true) => {
  on('env.get', (_: unknown, e: { name: string }) => ({ value: e.name === 'HOME' ? '/h' : undefined }))
  on('fs.exists', (_: unknown, e: { path: string }) => ({ value: e.path in files }))
  on('fs.read', (_: unknown, e: { path: string }) => ({ value: files[e.path] ?? '' }))
  on('process.run', () => ({ value: { exitCode: dark ? 0 : 1, stdout: dark ? 'Dark\n' : '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }))
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine: {e.props.text}</Text>
  })
}

const row = (text: string, kind: 'composer' | 'task-notification' = 'composer', surface: 'terminal' | 'desktop' = 'terminal') => ({
  plugin: 'user-mark',
  surface,
  component: 'UserMessage',
  requestId: 'u1',
  props: { text, origin: { kind }, isExpanded: false },
}) as any

const bars = async (ui: any) => (await ui.findAll({ type: 'Text', text: /^▎ $/ }))

test('a typed prompt gets a bar in the Starship palette colour and no background', async ($, on) => {
  engine(on, { '/h/.config/starship.toml': STARSHIP })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(row('Comment je règle K_z ?'))
  const found = await bars(ui)
  expect(found.length).toBe(1)
  expect(found[0]?.props.color).toBe('#f5c36a')
  expect(await ui.find({ type: 'Text', text: 'Comment je règle K_z ?' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^engine/ })).toBeUndefined()
  await ui.unmount()
})

test('a long prompt is wrapped and every line carries the bar', async ($, on) => {
  engine(on, { '/h/.config/starship.toml': STARSHIP })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const long = Array.from({ length: 40 }, (_, i) => `mot${i}`).join(' ') + '\n\nfin'
  const ui = await $.ui.mount(row(long))
  expect((await bars(ui)).length).toBe(5) // 3 wrapped lines at 77 cells, the blank line, "fin"
  await ui.unmount()
})

test('without Starship the Ghostty theme palette is used (last theme wins)', async ($, on) => {
  engine(on, {
    '/h/Library/Application Support/com.mitchellh.ghostty/config': GHOSTTY,
    '/h/Library/Application Support/com.mitchellh.ghostty/auto/theme.ghostty': 'theme = Carbonfox\n',
    '/Applications/Ghostty.app/Contents/Resources/ghostty/themes/Carbonfox': CARBONFOX,
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(row('hello'))
  expect((await bars(ui))[0]?.props.color).toBe('#78a9ff')
  await ui.unmount()
})

test('with no config at all the bar follows the Claude Code theme', async ($, on) => {
  engine(on, {})
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(row('hello'))
  expect((await bars(ui))[0]?.props.color).toBe('suggestion')
  await ui.unmount()
})

test('notifications and other surfaces keep the engine row', async ($, on) => {
  engine(on, { '/h/.config/starship.toml': STARSHIP })
  for (const r of [row('task done', 'task-notification'), row('hello', 'composer', 'desktop')]) {
    const ui = await $.ui.mount(r)
    expect((await ui.find({ type: 'Text' }))?.text).toMatch(/^engine: /)
    await ui.unmount()
  }
})

test('pasted text is grey under a caption, without its tags', async ($, on) => {
  engine(on, { '/h/.config/starship.toml': STARSHIP })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(row('look at this\n\n<pasted_content id="01b2">\nconst a = 1\nconst b = 2\n</pasted_content id="01b2">\nthen fix it'))
  expect(await ui.find({ type: 'Text', text: /pasted_content/ })).toBeUndefined()
  expect((await ui.find({ type: 'Text', text: 'pasted, 2 lines' }))?.props.dimColor).toBe(true)
  expect((await ui.find({ type: 'Text', text: 'const b = 2' }))?.props.dimColor).toBe(true)
  expect((await ui.find({ type: 'Text', text: 'look at this' }))?.props.dimColor).toBeFalsy()
  expect((await ui.find({ type: 'Text', text: 'then fix it' }))?.props.dimColor).toBeFalsy()
  expect((await bars(ui)).length).toBe(5)
  await ui.unmount()
})

test('a tag that is typed and never closed stays as written', async ($, on) => {
  engine(on, { '/h/.config/starship.toml': STARSHIP })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(row('what is <pasted_content id="1"> ?'))
  expect(await ui.find({ type: 'Text', text: 'what is <pasted_content id="1"> ?' })).toBeDefined()
  await ui.unmount()
})
