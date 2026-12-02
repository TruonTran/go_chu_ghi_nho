/* eslint-disable @next/next/no-html-link-for-pages */
/* eslint-disable react-hooks/set-state-in-effect */
'use client'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import TypingPractice from '@/features/typing/TypingPractice'
import { getLessons } from '@/lib/storage'
import type { Lesson } from '@/types'

function Inner() {
  const id = useSearchParams().get('id')
  const [lesson, setLesson] = useState<Lesson | null | undefined>(undefined)
  useEffect(() => { setLesson(getLessons().find(l => l.id === id) ?? null) }, [id])
  if (lesson === undefined) return <p className="opacity-60">Đang tải…</p>
  if (!lesson) return <p>Không tìm thấy bài. <a className="underline" href="/">Về trang chủ</a></p>
  return <TypingPractice key={lesson.id} lesson={lesson} />
}
export default function Page() {
  return <main className="mx-auto max-w-4xl p-6"><Suspense><Inner /></Suspense></main>
}
