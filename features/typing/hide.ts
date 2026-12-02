export type HideMode = 'off' | 'random' | 'first' | 'all'
const isWordChar = (c: string) => /[\p{L}\p{N}]/u.test(c)

function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** hidden[i] = true nếu ký tự i bị che. random: ẩn pct% số từ; first: chỉ chừa chữ đầu mỗi từ. */
export function buildHidden(target: string[], mode: HideMode, pct: number, seed: number): boolean[] {
  const h: boolean[] = new Array(target.length).fill(false)
  if (mode === 'off') return h
  if (mode === 'all') return h.fill(true)
  const rnd = mulberry32(seed)
  let i = 0
  while (i < target.length) {
    if (!isWordChar(target[i])) { i++; continue }
    let j = i
    while (j < target.length && isWordChar(target[j])) j++
    if (mode === 'first') { for (let k = i + 1; k < j; k++) h[k] = true }
    else if (rnd() * 100 < pct) { for (let k = i; k < j; k++) h[k] = true }
    i = j
  }
  return h
}
