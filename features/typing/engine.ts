const segmenter = new Intl.Segmenter('vi', { granularity: 'grapheme' })
export const toGraphemes = (s: string) =>
  Array.from(segmenter.segment(s.replace(/\r\n?/g, '\n').normalize('NFC')), x => x.segment)

// Ký tự "typographic" được coi là tương đương với ký tự bàn phím
const EQUIV: Record<string, string> = {
  '‘': "'", '’': "'", '‚': "'", '′': "'", '`': "'",
  '“': '"', '”': '"', '„': '"', '″': '"',
  '–': '-', '—': '-', '−': '-', '\u00a0': ' ', '\u2009': ' ', '\u202f': ' ',
}
const key = (c: string) => EQUIV[c] ?? c
const same = (a: string, b: string) => key(a) === key(b)
const base = (c: string) =>
  c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
const BOUNDARY = /[\s\p{P}]/u

/** soft = đang dở dang do bộ gõ (a → á, d → đ, uo → ươ), chưa tính là lỗi cho tới khi gõ sang từ khác */
export type CharState = 'idle' | 'correct' | 'soft' | 'wrong'

export function charStates(target: string[], typed: string[]): CharState[] {
  const out: CharState[] = new Array(typed.length)
  let boundaryAfter = false
  for (let i = typed.length - 1; i >= 0; i--) {
    if (same(typed[i], target[i])) out[i] = 'correct'
    else if (!boundaryAfter && base(typed[i]) === base(target[i])) out[i] = 'soft'
    else out[i] = 'wrong'
    if (BOUNDARY.test(typed[i])) boundaryAfter = true
  }
  return out
}

export function applyInput(target: string[], value: string, strict: boolean, prev: string[]) {
  let t = toGraphemes(value).slice(0, target.length)
  if (strict) {
    const i = charStates(target, t).indexOf('wrong')
    if (i >= 0 && i < t.length - 1) {
      if (t.length > prev.length) return { t: prev, rejected: true } // từ chối phím, giữ nguyên
      t = t.slice(0, i + 1)
    }
  }
  return { t, rejected: false }
}

export interface Stats { correct: number; wrong: number; remaining: number; progress: number; accuracy: number; wpm: number }
export function computeStats(target: string[], typed: string[], states: CharState[], total: number, mistakes: number, seconds: number): Stats {
  const correct = states.filter(s => s === 'correct').length
  return {
    correct, wrong: states.filter(s => s === 'wrong').length,
    remaining: target.length - typed.length,
    progress: target.length ? Math.round((typed.length / target.length) * 100) : 0,
    accuracy: total ? Math.round((1 - mistakes / total) * 100) : 100,
    wpm: seconds > 0 ? Math.round(correct / 5 / (seconds / 60)) : 0,
  }
}
