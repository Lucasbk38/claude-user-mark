import type { EngineInterface, Register } from 'claude-code'

import { fromStarship, ghosttyPalette, ghosttyTheme } from './colors'
import { caption, parts } from './pasted'
import { wrap } from './wrap'

// Marks the person's own messages in the transcript with a thin bar down
// their left edge, in the colour of their prompt (Starship palette), and no
// background: the engine paints a user row with an opaque background, which
// shows as a solid band over a translucent terminal.

let SOURCE = 'starship' // starship | ghostty | theme
let STARSHIP_KEY = 'git-fg' // the palette's soft foreground tone (the git segment's text)
let GHOSTTY_INDEX = 4 // the Ghostty palette slot used when Starship has none
let FALLBACK = 'suggestion' // a Claude Code theme key: follows its light/dark
let BAR = '▎'
let DIM = false

// Resolved at session start (and again on each reload).
let barColor: string = FALLBACK

const readText = async ($: EngineInterface, path: string) => {
  try {
    return (await $.fs.exists(path)) ? await $.fs.read(path) : undefined
  } catch {
    return undefined
  }
}

const isDarkMode = async ($: EngineInterface) => {
  try {
    const r = await $.process.run(['/usr/bin/defaults', 'read', '-g', 'AppleInterfaceStyle'], { timeoutMs: 3000 })
    return r.stdout.trim() === 'Dark'
  } catch {
    return true
  }
}

const fromGhostty = async ($: EngineInterface, home: string) => {
  for (const dir of [`${home}/.config/ghostty`, `${home}/Library/Application Support/com.mitchellh.ghostty`]) {
    const main = await readText($, `${dir}/config`)
    if (main === undefined) continue
    // Included files are read after the main config, in order.
    const configs = [main]
    for (const m of main.matchAll(/^\s*config-file\s*=\s*\??(.+?)\s*$/gm)) {
      const p = (m[1] ?? '').replace(/^["']|["']$/g, '')
      const text = await readText($, p.startsWith('/') ? p : p.startsWith('~/') ? home + p.slice(1) : `${dir}/${p}`)
      if (text !== undefined) configs.push(text)
    }
    const name = ghosttyTheme(configs, await isDarkMode($))
    if (!name) return undefined
    for (const t of [`${dir}/themes/${name}`, `${home}/.config/ghostty/themes/${name}`,
      `/Applications/Ghostty.app/Contents/Resources/ghostty/themes/${name}`]) {
      const theme = await readText($, t)
      if (theme !== undefined) return ghosttyPalette(theme, GHOSTTY_INDEX)
    }
  }
  return undefined
}

const resolveColor = async ($: EngineInterface) => {
  if (/^#[0-9a-fA-F]{6}$/.test(SOURCE)) return SOURCE
  if (SOURCE === 'theme') return FALLBACK
  const home = (await $.env.get('HOME')) ?? ''
  if (SOURCE === 'starship') {
    const toml = await readText($, (await $.env.get('STARSHIP_CONFIG')) || `${home}/.config/starship.toml`)
    const c = toml && fromStarship(toml, STARSHIP_KEY)
    if (c) return c
  }
  return (await fromGhostty($, home)) ?? FALLBACK
}

export const register: Register = (on, options) => {
  if (typeof options.source === 'string' && options.source) SOURCE = options.source
  if (typeof options.starshipKey === 'string' && options.starshipKey) STARSHIP_KEY = options.starshipKey
  if (typeof options.ghosttyIndex === 'number') GHOSTTY_INDEX = options.ghosttyIndex
  if (typeof options.fallback === 'string' && options.fallback) FALLBACK = options.fallback
  if (typeof options.bar === 'string' && options.bar) BAR = options.bar
  if (typeof options.dim === 'boolean') DIM = options.dim
  barColor = FALLBACK

  on('session.start', async ($, e, next) => {
    barColor = await resolveColor($).catch(() => FALLBACK)
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    const kind = e.props.origin.kind
    if (e.surface !== 'terminal' || (kind !== 'composer' && kind !== 'bridge')) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const width = (e.viewport?.columns ?? 80) - 3 // the bar, its space, a margin
    return (
      <Box flexDirection="column" marginTop={1}>
        {parts(e.props.text).flatMap((part, n) => [
          part.isPasted ? (
            <Box key={`p${n}`}>
              <Text color={barColor} dimColor>{BAR} </Text>
              <Text dimColor italic>{caption(part.text)}</Text>
            </Box>
          ) : null,
          ...wrap(part.text, width).map((line, i) => (
            <Box key={`l${n}-${i}`}>
              <Text color={barColor} dimColor={DIM || part.isPasted}>{BAR} </Text>
              <Text dimColor={part.isPasted}>{line || ' '}</Text>
            </Box>
          )),
        ])}
      </Box>
    )
  })
}
