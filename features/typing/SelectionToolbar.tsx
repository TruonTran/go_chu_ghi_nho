'use client'
import { type RefObject, useEffect, useRef, useState } from 'react'
import { speak, speechSupported, stopSpeaking } from '@/lib/speech'
import { pickFrom, translate, type Lang } from '@/lib/translate'

type Panel = { status: 'loading' | 'done' | 'error'; text: string } | null
const code = (l: Lang) => (l === 'vi' ? 'vi-VN' : 'en-US')

export default function SelectionToolbar({ boxRef, hint }: { boxRef: RefObject<HTMLElement | null>; hint: Lang }) {
  const [sel, setSel] = useState<{ text: string; x: number; y: number } | null>(null)
  const [from, setFrom] = useState<Lang>(hint)
  const [panel, setPanel] = useState<Panel>(null)
  const [speaking, setSpeaking] = useState(false)
  const run = useRef(0)
  const to: Lang = from === 'vi' ? 'en' : 'vi'

  useEffect(() => {
    const onSel = () => {
      const s = window.getSelection(), box = boxRef.current
      if (!s || s.isCollapsed || !box || !s.anchorNode || !box.contains(s.anchorNode)) { setSel(null); return }
      const text = s.toString().replace(/↵/g, '').trim()
      if (!text) { setSel(null); return }
      const r = s.getRangeAt(0).getBoundingClientRect()
      setSel(p => ({ text, x: r.left + r.width / 2, y: r.top, ...(p?.text === text ? {} : {}) }))
    }
    document.addEventListener('selectionchange', onSel)
    return () => { document.removeEventListener('selectionchange', onSel); stopSpeaking() }
  }, [boxRef])

  const text = sel?.text
  useEffect(() => { // đổi vùng chọn → xóa kết quả cũ, đoán lại chiều dịch
    run.current++; setPanel(null)
    if (text) setFrom(pickFrom(text, hint))
  }, [text, hint])

  async function go(f: Lang) {
    if (!sel) return
    const id = ++run.current
    setPanel({ status: 'loading', text: '' })
    try {
      const r = await translate(sel.text, f, f === 'vi' ? 'en' : 'vi')
      if (id === run.current) setPanel({ status: 'done', text: r })
    } catch {
      if (id === run.current) setPanel({ status: 'error', text: 'Không dịch được, thử lại sau.' })
    }
  }
  function swap() { const f = to; setFrom(f); if (panel) go(f) }

  if (!sel) return null
  const left = Math.min(Math.max(sel.x, 170), window.innerWidth - 170)
  return (
    <div onMouseDown={e => e.preventDefault()} // giữ nguyên vùng chọn
      style={{ position: 'fixed', left, top: Math.max(sel.y - 8, 150), transform: 'translate(-50%,-100%)' }}
      className="z-50 flex w-80 max-w-[calc(100vw-1rem)] flex-col items-center gap-2">
      {panel && (
        <div className="w-full rounded-lg bg-neutral-900 p-3 text-sm text-white shadow-xl ring-1 ring-white/10">
          <div className="mb-1 flex items-center gap-2 text-xs opacity-70">
            <span>{from.toUpperCase()} → {to.toUpperCase()}</span>
            <button onClick={swap} title="Đổi chiều dịch" className="hover:text-emerald-300">⇄</button>
            <button onClick={() => setPanel(null)} className="ml-auto hover:text-red-300">✕</button>
          </div>
          <p className={panel.status === 'error' ? 'text-red-300' : ''}>{panel.status === 'loading' ? 'Đang dịch…' : panel.text}</p>
          {panel.status === 'done' && speechSupported() && (
            <button onClick={() => speak(panel.text, code(to))} className="mt-1 text-xs opacity-70 hover:opacity-100">🔊 Đọc bản dịch</button>
          )}
        </div>
      )}
      <div className="flex gap-1 rounded-full bg-emerald-600 p-1 text-sm text-white shadow-lg">
        {speechSupported() && (
          <button className="rounded-full px-3 py-1 hover:bg-emerald-500" onClick={() => {
            if (speaking) { stopSpeaking(); setSpeaking(false) }
            else { setSpeaking(true); speak(sel.text, code(from), () => setSpeaking(false)) }
          }}>{speaking ? '⏹ Dừng' : '🔊 Đọc'}</button>
        )}
        <button className="rounded-full px-3 py-1 hover:bg-emerald-500" onClick={() => go(from)}>🌐 Dịch</button>
      </div>
    </div>
  )
}
