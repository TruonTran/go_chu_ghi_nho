import type { Lesson, Result } from '@/types'
function read<T>(k: string): T[] { try { return JSON.parse(localStorage.getItem(k) || '[]') } catch { return [] } }
const write = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v))
export const getLessons = () => read<Lesson>('memotype:lessons')
export function addLesson(text: string): Lesson {
  const l: Lesson = { id: crypto.randomUUID(), title: text.trim().split('\n')[0].slice(0, 40) || 'Bài mới', text, createdAt: Date.now() }
  write('memotype:lessons', [l, ...getLessons()]); return l
}
export const removeLesson = (id: string) => write('memotype:lessons', getLessons().filter(l => l.id !== id))
export const getHistory = () => read<Result>('memotype:history')
export const addResult = (r: Result) => write('memotype:history', [r, ...getHistory()])
