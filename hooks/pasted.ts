// The engine hands pasted text over between two tags, <pasted_content id="…"> and </pasted_content id="…">: the person never
// typed them, so a message is cut into what was typed and what was pasted.

export type Part = { isPasted: boolean; text: string }

const PASTE = /<pasted_content\b([^>]*)>([\s\S]*?)<\/pasted_content\b\1>/g
const trim = (text: string) => text.replace(/^(?:[ \t]*\n)+|\s+$/g, '')

export const parts = (message: string): Part[] => {
  const out: Part[] = []
  let from = 0
  const add = (isPasted: boolean, text: string) => { if (trim(text)) out.push({ isPasted, text: trim(text) }) }
  for (const m of message.matchAll(PASTE)) {
    add(false, message.slice(from, m.index))
    add(true, m[2] ?? '')
    from = m.index + m[0].length
  }
  add(false, message.slice(from))
  return out.length > 0 ? out : [{ isPasted: false, text: trim(message) }]
}

export const caption = (text: string) => {
  const n = text.split('\n').length
  return n === 1 ? 'pasted' : `pasted, ${n} lines`
}
