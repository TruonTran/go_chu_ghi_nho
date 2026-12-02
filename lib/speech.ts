const VI = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i
export const detectLang = (text: string) => (VI.test(text) ? 'vi-VN' : 'en-US')
export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window

let token = 0
function pickVoice(lang: string) {
  const voices = speechSynthesis.getVoices()
  return voices.find(v => v.lang.replace('_', '-') === lang) ?? voices.find(v => v.lang.toLowerCase().startsWith(lang.slice(0, 2)))
}

/** Đọc theo từng câu để tránh Chrome tự dừng với đoạn dài. */
export function speak(text: string, lang: string, onEnd?: () => void) {
  if (!speechSupported()) return
  speechSynthesis.cancel()
  const my = ++token
  const chunks = text.split(/(?<=[.!?…;\n])\s*/).map(s => s.trim()).filter(Boolean)
  const voice = pickVoice(lang)
  chunks.forEach((c, i) => {
    const u = new SpeechSynthesisUtterance(c)
    u.lang = lang; u.rate = 0.95
    if (voice) u.voice = voice
    if (i === chunks.length - 1) u.onend = u.onerror = () => { if (my === token) onEnd?.() }
    speechSynthesis.speak(u)
  })
}
export function stopSpeaking() { token++; if (speechSupported()) speechSynthesis.cancel() }
