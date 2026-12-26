// Word-wraps text into lines of at most `width` terminal cells, so the bar
// drawn beside each line runs the whole height of the message.

const WIDE = /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]|\p{Extended_Pictographic}/u
const ZERO = /\p{Mn}|\p{Me}|[​-‏️]/u

// Wrapping measures every line again for each word, on every draw: plain ASCII is as wide as it is long.
const PLAIN = /^[\x00-\x7f]*$/

export const cells = (s: string) => {
  if (PLAIN.test(s)) return s.length
  let n = 0
  for (const ch of s) n += ZERO.test(ch) ? 0 : WIDE.test(ch) ? 2 : 1
  return n
}

// Splits a word too long for one line at `width` cells.
const chop = (word: string, width: number) => {
  const out: string[] = []
  let cur = ''
  for (const ch of word) {
    if (cells(cur + ch) > width && cur) { out.push(cur); cur = '' }
    cur += ch
  }
  if (cur) out.push(cur)
  return out
}

export const wrap = (text: string, width: number): string[] => {
  const w = Math.max(1, width)
  const lines: string[] = []
  for (const para of text.replace(/\t/g, '    ').replace(/\r\n?/g, '\n').split('\n')) {
    if (cells(para) <= w) { lines.push(para); continue }
    let cur = ''
    for (const tok of para.split(/(\s+)/)) {
      if (!tok) continue
      if (cells(cur + tok) <= w) { cur += tok; continue }
      if (/^\s+$/.test(tok)) { lines.push(cur); cur = ''; continue }
      if (cur.trim()) lines.push(cur.replace(/\s+$/, ''))
      const pieces = chop(tok, w)
      lines.push(...pieces.slice(0, -1))
      cur = pieces[pieces.length - 1] ?? ''
    }
    if (cur || lines.length === 0) lines.push(cur.replace(/\s+$/, ''))
  }
  return lines
}
