'use client'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import type { Lesson } from '@/types'
import { addResult } from '@/lib/storage'
import { detectLang, stopSpeaking } from '@/lib/speech'
import SelectionToolbar from './SelectionToolbar'
import { buildHidden, type HideMode } from './hide'
import { applyInput, charStates, computeStats, toGraphemes, type CharState } from './engine'

const COLOR: Record<CharState, string> = {
  idle: 'text-slate-500', correct: 'text-emerald-400', soft: 'text-amber-300', wrong: 'text-red-400 bg-red-500/20 char-wrong',
}
const Char = memo(function Char({ c, cls, cur, mask }: { c: string; cls: string; cur: boolean; mask: string | null }) {
  return <span data-cur={cur ? '1' : undefined} className={`${cls} ${cur ? 'cursor-mark' : ''} ${mask !== null ? 'select-none' : ''}`}>{mask !== null ? mask : c === '\n' ? '↵\n' : c}</span>
})
const Text = memo(function Text({ target, states, bad, hidden, peek, blank }: { target: string[]; states: CharState[]; bad: boolean; hidden: boolean[]; peek: boolean; blank: boolean }) {
  return <>{target.map((c, i) => {
    const st = i < states.length ? states[i] : 'idle'
    return <Char key={i} c={c} cur={i === states.length} mask={!peek && hidden[i] && i >= states.length ? (blank ? '' : '_') : null} cls={st === 'soft' && bad ? COLOR.wrong : COLOR[st]} />
  })}</>
})

export default function TypingPractice({ lesson }: { lesson: Lesson }) {
  const target = useMemo(() => toGraphemes(lesson.text), [lesson.text])
  const [typed, setTyped] = useState<string[]>([])
  const [strict, setStrict] = useState(true)
  const [fontSize, setFontSize] = useState(28)
  const [total, setTotal] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [start, setStart] = useState<number | null>(null)
  const [now, setNow] = useState(0)
  const [done, setDone] = useState(false)
  const [bad, setBad] = useState(false)
  const [peek, setPeek] = useState(false)
  const [seed, setSeed] = useState(() => Date.now())
  const [hide, setHide] = useState<{ mode: HideMode; pct: number }>(() => {
    try { return JSON.parse(localStorage.getItem('memotype:hide') || '') } catch { return { mode: 'off', pct: 50 } }
  })
  const input = useRef<HTMLTextAreaElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const composing = useRef(false)
  const seen = useRef(new Set<number>())
  const lang = useMemo(() => detectLang(lesson.text), [lesson.text])
  const states = useMemo(() => charStates(target, typed), [target, typed])
  const hidden = useMemo(() => buildHidden(target, hide.mode, hide.pct, seed), [target, hide, seed])

  useEffect(() => { input.current?.focus() }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      stopSpeaking(); window.getSelection()?.removeAllRanges(); input.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    if (!start || done) return
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [start, done])
  useEffect(() => { try { localStorage.setItem('memotype:hide', JSON.stringify(hide)) } catch { /* ignore */ } }, [hide])
  useEffect(() => { // giữ Alt để xem tạm
    const d = (e: KeyboardEvent) => { if (e.key === 'Alt') { e.preventDefault(); setPeek(true) } }
    const u = (e: KeyboardEvent) => { if (e.key === 'Alt') { e.preventDefault(); setPeek(false) } }
    const b = () => setPeek(false)
    window.addEventListener('keydown', d); window.addEventListener('keyup', u); window.addEventListener('blur', b)
    return () => { window.removeEventListener('keydown', d); window.removeEventListener('keyup', u); window.removeEventListener('blur', b) }
  }, [])
  useEffect(() => { // chỉ cuộn khi con trỏ rời vùng giữa, không cuộn mỗi phím
    const b = box.current, el = b?.querySelector<HTMLElement>('[data-cur]')
    if (!b || !el) return
    const y = el.offsetTop - b.scrollTop
    if (y > b.clientHeight * 0.6 || y < b.clientHeight * 0.25) b.scrollTo({ top: el.offsetTop - b.clientHeight / 2, behavior: 'smooth' })
  }, [typed.length])

  const seconds = start ? (Math.max(now, start) - start) / 1000 : 0
  const s = computeStats(target, typed, states, total, mistakes, seconds)

  function handle(value: string) {
    const { t, rejected } = applyInput(target, value, strict, typed)
    if (rejected) { setBad(true); setTimeout(() => setBad(false), 300) }
    seen.current.forEach(i => { if (i >= t.length) seen.current.delete(i) })
    const st = charStates(target, t)
    let tot = total, m = mistakes
    st.forEach((x, i) => { // chỉ tính khi ký tự đã "chốt" (không phải soft)
      if (x !== 'soft' && !seen.current.has(i)) { seen.current.add(i); tot++; if (x === 'wrong') m++ }
    })
    if (t.length && !start) { setStart(Date.now()); setNow(Date.now()) }
    setTyped(t); setTotal(tot); setMistakes(m)
    const v = t.join('')
    if (input.current && input.current.value !== v) input.current.value = v
    if (t.length === target.length && st.every(x => x === 'correct')) {
      const end = Date.now(); setNow(end); setDone(true)
      const sec = (end - (start ?? end)) / 1000
      const fin = computeStats(target, t, st, tot, m, sec)
      addResult({ id: crypto.randomUUID(), lessonId: lesson.id, title: lesson.title, at: end, seconds: Math.round(sec), chars: target.length, wpm: fin.wpm, accuracy: fin.accuracy, mistakes: m })
    }
  }

  function reset() {
    seen.current.clear(); setSeed(Date.now())
    setTyped([]); setTotal(0); setMistakes(0); setStart(null); setDone(false); setNow(0)
    if (input.current) input.current.value = ''; input.current?.focus()
  }

  if (done) return (
    <div className="mx-auto max-w-md space-y-4 text-center anim-pop">
      <h2 className="text-2xl font-bold">Hoàn thành 🎉</h2>
      <dl className="grid grid-cols-2 gap-3 text-left stagger">
        {[['Thời gian', `${Math.round(seconds)}s`], ['Số ký tự', target.length], ['WPM', s.wpm], ['Chính xác', `${s.accuracy}%`], ['Tổng lỗi', mistakes]].map(([k, v]) => (
          <div key={k} className="surface p-3"><dt className="text-sm opacity-60">{k}</dt><dd className="text-xl font-semibold">{v}</dd></div>
        ))}
      </dl>
      <div className="flex justify-center gap-3">
        <button onClick={reset} className="btn btn-primary px-4 py-2">Luyện lại</button>
        <a href="/" className="btn btn-ghost px-4 py-2">Về trang chủ</a>
      </div>
    </div>
  )

  return (
    <div className="space-y-4" onClick={() => { if (!window.getSelection()?.toString()) input.current?.focus() }}>
      <div className="progress"><div style={{ width: `${s.progress}%` }} /></div>
      <div onClick={e => e.stopPropagation()} className="flex flex-wrap items-center gap-4 text-sm opacity-80">
        <span>{s.progress}%</span><span>WPM {s.wpm}</span><span>Acc {s.accuracy}%</span>
        <span className="text-emerald-400">✓ {s.correct}</span><span className="text-red-400">✗ {s.wrong}</span>
        <span>Còn {s.remaining}</span><span>{Math.round(seconds)}s</span>
        <select value={hide.mode} className="field px-1 py-0.5"
          onChange={e => { setHide(h => ({ ...h, mode: e.target.value as HideMode })); input.current?.focus() }}>
          <option value="off">Hiện chữ</option><option value="random">Ẩn từ</option><option value="first">Chỉ chữ đầu</option><option value="all">Ẩn hết</option>
        </select>
        {hide.mode === 'random' && (<>
          <input type="range" min={10} max={100} step={10} value={hide.pct} onChange={e => setHide(h => ({ ...h, pct: +e.target.value }))} />
          <span>{hide.pct}%</span>
          <button title="Chọn lại từ bị ẩn" onClick={() => { setSeed(Date.now()); input.current?.focus() }}>🔀</button>
        </>)}
        {hide.mode !== 'off' && (
          <button className="btn btn-ghost px-2 py-0.5" title="Giữ chuột hoặc giữ phím Alt để xem tạm"
            onMouseDown={e => { e.preventDefault(); setPeek(true) }} onMouseUp={() => setPeek(false)} onMouseLeave={() => setPeek(false)}
            onTouchStart={() => setPeek(true)} onTouchEnd={() => setPeek(false)}>👁 Xem (giữ)</button>
        )}
        <label className="ml-auto flex items-center gap-1"><input type="checkbox" checked={strict} onChange={e => setStrict(e.target.checked)} />Strict</label>
        <label className="flex items-center gap-1">Cỡ chữ<input type="range" min={16} max={40} value={fontSize} onChange={e => setFontSize(+e.target.value)} /></label>
      </div>
      <div ref={box} className="relative h-[calc(100vh-11rem)] min-h-[24rem] overflow-y-auto surface typing rounded-xl p-6 font-mono leading-loose whitespace-pre-wrap break-words" style={{ fontSize }}>
        <Text target={target} states={states} bad={bad} hidden={hidden} peek={peek} blank={hide.mode === 'all'} />
      </div>
      <SelectionToolbar boxRef={box} hint={lang === 'vi-VN' ? 'vi' : 'en'} />
      <textarea ref={input} className="absolute h-px w-px opacity-0" autoCapitalize="off" autoCorrect="off" spellCheck={false}
        onCompositionStart={() => { composing.current = true }}
        onCompositionEnd={e => { composing.current = false; handle(e.currentTarget.value) }}
        onChange={e => { if (!composing.current) handle(e.target.value) }} />
    </div>
  )
}
