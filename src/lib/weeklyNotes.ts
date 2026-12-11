import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js'
import type { JSONContent } from '@tiptap/core'

export interface WeeklyNote {
  weekStart: string
  content: JSONContent
  updatedAt: string
}

interface WeeklyNoteRow {
  week_start: string
  content: JSONContent | null
  updated_at: string
}

function fail(error: PostgrestError | null, context: string): never {
  throw new Error(`${context}: ${error?.message ?? 'неизвестная ошибка Supabase'}`)
}

export async function fetchWeeklyNote(
  client: SupabaseClient,
  userId: string,
  weekStart: string,
): Promise<WeeklyNote | null> {
  const { data, error } = await client
    .from('weekly_notes')
    .select('week_start,content,updated_at')
    .eq('user_id', userId)
    .eq('week_start', weekStart)
    .maybeSingle()

  if (error) fail(error, 'Не удалось загрузить заметку')

  const row = data as WeeklyNoteRow | null
  if (!row) return null

  return {
    weekStart: row.week_start,
    content: row.content ?? { type: 'doc', content: [] },
    updatedAt: row.updated_at,
  }
}

export async function saveWeeklyNote(
  client: SupabaseClient,
  userId: string,
  weekStart: string,
  content: JSONContent,
): Promise<string> {
  const updatedAt = new Date().toISOString()
  const { data, error } = await client
    .from('weekly_notes')
    .upsert(
      {
        user_id: userId,
        week_start: weekStart,
        content,
        updated_at: updatedAt,
      },
      { onConflict: 'user_id,week_start' },
    )
    .select('updated_at')
    .single()

  if (error) fail(error, 'Не удалось сохранить заметку')

  return (data as { updated_at: string } | null)?.updated_at ?? updatedAt
}
