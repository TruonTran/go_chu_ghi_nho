export interface Lesson { id: string; title: string; text: string; createdAt: number }
export interface Result { id: string; lessonId: string; title: string; at: number; seconds: number; chars: number; wpm: number; accuracy: number; mistakes: number }
