import { detectLang } from './speech'
export type Lang = 'vi' | 'en'
export const pickFrom = (text: string, hint: Lang): Lang => (detectLang(text) === 'vi-VN' ? 'vi' : hint)

interface TranslatorLike { translate(text: string): Promise<string> }
interface TranslatorCtor {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<string>
  create(o: { sourceLanguage: string; targetLanguage: string }): Promise<TranslatorLike>
}
const cache = new Map<string, string>()
const decode = (s: string) => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value }

function chunk(text: string, max = 450): string[] {
  const out: string[] = []; let cur = ''
  for (const s of text.split(/(?<=[.!?…\n])\s*/)) {
    if ((cur + ' ' + s).length > max && cur) { out.push(cur); cur = '' }
    let rest = s
    while (rest.length > max) { out.push(rest.slice(0, max)); rest = rest.slice(max) }
    cur = cur ? cur + ' ' + rest : rest
  }
  if (cur.trim()) out.push(cur)
  return out
}

export async function translate(text: string, from: Lang, to: Lang): Promise<string> {
  const k = `${from}|${to}|${text}`
  const hit = cache.get(k); if (hit) return hit
  const T = (globalThis as unknown as { Translator?: TranslatorCtor }).Translator
  if (T) { // 1) Translator API tích hợp trong Chrome (chạy trên máy, miễn phí)
    try {
      const o = { sourceLanguage: from, targetLanguage: to }
      if ((await T.availability(o)) !== 'unavailable') {
        const r = await (await T.create(o)).translate(text)
        cache.set(k, r); return r
      }
    } catch { /* rơi xuống phương án 2 */ }
  }
  const parts: string[] = [] // 2) MyMemory (miễn phí, có giới hạn dung lượng/ngày)
  for (const p of chunk(text)) {
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(p)}&langpair=${from}|${to}`)
    const j = await res.json()
    if (j.responseStatus !== 200) throw new Error(String(j.responseDetails ?? 'translate failed'))
    parts.push(decode(j.responseData.translatedText))
  }
  const r = parts.join(' '); cache.set(k, r); return r
}
