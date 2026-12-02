/* eslint-disable react-hooks/set-state-in-effect */
'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { addLesson, getHistory, getLessons, removeLesson } from '@/lib/storage'
import type { Lesson, Result } from '@/types'

export default function Home() {
  const router = useRouter()
  const [text, setText] = useState('')
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [history, setHistory] = useState<Result[]>([])
  const refresh = () => { setLessons(getLessons()); setHistory(getHistory()) }
  useEffect(refresh, [])
  const words = text.trim() ? text.trim().split(/\s+/).length : 0

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-6">
      <header><h1 className="text-3xl font-bold">Ghi nhớ cùng Cua</h1>
        <p className="opacity-70">Dán bài cần học, nhìn mẫu và gõ lại từng ký tự để vừa luyện gõ vừa ghi nhớ.</p></header>
      <section className="space-y-2">
        <textarea value={text} onChange={e => setText(e.target.value)} rows={10} placeholder="Dán văn bản cần học…"
          className="w-full rounded-xl bg-white/5 p-4 outline-none focus:ring-2 ring-emerald-500" />
        <div className="flex items-center gap-3 text-sm">
          <span className="opacity-60">{[...text].length} ký tự · {words} từ</span>
          <button onClick={() => setText('')} className="ml-auto rounded bg-white/10 px-3 py-1.5 hover:bg-white/20">Xóa</button>
          <button disabled={!text.trim()} onClick={() => router.push(`/practice?id=${addLesson(text).id}`)}
            className="rounded bg-emerald-600 px-4 py-1.5 hover:bg-emerald-500 disabled:opacity-40">Bắt đầu luyện tập</button>
        </div>
      </section>
      <section><h2 className="mb-2 font-semibold">Bài luyện tập</h2>
        {!lessons.length && <p className="opacity-50">Chưa có bài nào.</p>}
        <ul className="space-y-2">{lessons.map(l => (
          <li key={l.id} className="flex items-center gap-2 rounded-lg bg-white/5 p-3">
            <a href={`/practice?id=${l.id}`} className="flex-1 hover:underline">{l.title}</a>
            <button onClick={() => { removeLesson(l.id); refresh() }} className="text-sm opacity-50 hover:opacity-100">Xóa</button>
          </li>))}</ul>
      </section>
      <section><h2 className="mb-2 font-semibold">Lịch sử</h2>
        {!history.length && <p className="opacity-50">Chưa có lần luyện nào.</p>}
        <ul className="space-y-1 text-sm">{history.slice(0, 10).map(r => (
          <li key={r.id} className="opacity-80">{r.title} — {r.wpm} WPM · {r.accuracy}% · {r.seconds}s</li>))}</ul>
      </section>
    </main>
  )
}
