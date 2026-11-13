// Reads the bar colour from the person's own configs: the active Starship
// palette first (the colour of the prompt they type at), then the Ghostty
// theme's palette, else a Claude Code theme key.

// xterm 256-colour index -> #rrggbb
export const xterm = (n: number): string => {
  const base = ['000000', '800000', '008000', '808000', '000080', '800080', '008080', 'c0c0c0',
    '808080', 'ff0000', '00ff00', 'ffff00', '0000ff', 'ff00ff', '00ffff', 'ffffff']
  if (n < 16) return `#${base[n]}`
  if (n < 232) {
    const v = [0, 95, 135, 175, 215, 255]
    const i = n - 16
    const hex = (x: number) => (v[x] ?? 0).toString(16).padStart(2, '0')
    return `#${hex(Math.floor(i / 36))}${hex(Math.floor(i / 6) % 6)}${hex(i % 6)}`
  }
  const g = (8 + (n - 232) * 10).toString(16).padStart(2, '0')
  return `#${g}${g}${g}`
}

// A Starship colour spec ("208", "#ff8700", "bright-blue") as a colour a Text
// takes, or undefined when it names nothing usable.
export const starshipColor = (v: string): string | undefined => {
  const s = v.trim().replace(/^fg:|^bg:/, '')
  if (/^\d{1,3}$/.test(s) && Number(s) < 256) return xterm(Number(s))
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase()
  if (/^#[0-9a-fA-F]{3}$/.test(s)) return `#${[...s.slice(1)].map(c => c + c).join('')}`.toLowerCase()
  return undefined
}

// The active palette's `key` colour in a starship.toml.
export const fromStarship = (toml: string, key: string): string | undefined => {
  // Multi-line strings (the prompt's `format`) hold lines starting with '['.
  const bare = toml.replace(/"""[\s\S]*?"""|'''[\s\S]*?'''/g, '""')
  const top = bare.split(/^\[[^\]\n]+\]\s*$/m)[0] ?? ''
  const palette = /^\s*palette\s*=\s*["']([^"']+)["']/m.exec(top)?.[1]
  if (!palette) return undefined
  const esc = palette.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const section = new RegExp(`^\\[palettes\\.${esc}\\]\\s*$([\\s\\S]*?)(?=^\\[|(?![\\s\\S]))`, 'm').exec(bare)?.[1]
  if (!section) return undefined
  const ek = key.replace(/[-.*+?^${}()|[\]\\]/g, '\\$&')
  const value = new RegExp(`^\\s*${ek}\\s*=\\s*["']([^"']+)["']`, 'm').exec(section)?.[1]
  return value ? starshipColor(value) : undefined
}

// The theme a Ghostty config ends on: the last `theme =` of the main config
// and of the files it includes after it (`config-file`), as Ghostty reads them.
// `light:X,dark:Y` picks by the system appearance.
export const ghosttyTheme = (configs: string[], isDark: boolean): string | undefined => {
  let theme: string | undefined
  for (const text of configs) {
    for (const m of text.matchAll(/^\s*theme\s*=\s*(.+?)\s*$/gm)) theme = (m[1] ?? '').replace(/^["']|["']$/g, '')
  }
  if (!theme) return undefined
  const pair = /(?:^|,)\s*light:([^,]+)/.exec(theme)?.[1], dark = /(?:^|,)\s*dark:([^,]+)/.exec(theme)?.[1]
  return (isDark ? dark : pair) ?? (pair || dark ? undefined : theme)
}

// `palette = N=#hex` entry of a Ghostty theme file.
export const ghosttyPalette = (themeText: string, index: number): string | undefined =>
  new RegExp(`^\\s*palette\\s*=\\s*${index}\\s*=\\s*(#[0-9a-fA-F]{6})`, 'm').exec(themeText)?.[1]?.toLowerCase()
