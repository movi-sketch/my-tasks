import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js'
import type { Gamification } from '../gamification'
import type { Priority, Task } from '../types'

export interface RemoteState {
  tasks: Task[]
  gamification: Gamification | null
  onboarded: boolean
}

export interface TaskPatch {
  title?: string
  description?: string
  priority?: Priority
  dueDate?: string | null
  done?: boolean
  completedAt?: string | null
}

interface TaskRow {
  id: string
  user_id: string
  title: string
  description: string
  priority: Priority
  due_date: string | null
  done: boolean
  created_at: string
  completed_at: string | null
}

interface GameRow {
  user_id: string
  xp: number
  awarded: Record<string, number> | null
  streak: number
  last_active_date: string | null
  onboarded: boolean | null
}

function fail(error: PostgrestError | null, context: string): never {
  throw new Error(`${context}: ${error?.message ?? 'неизвестная ошибка Supabase'}`)
}

function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    dueDate: row.due_date,
    done: row.done,
    createdAt: row.created_at,
    completedAt: row.completed_at,
  }
}

function toGame(row: GameRow): Gamification {
  return {
    xp: row.xp,
    awarded: row.awarded ?? {},
    streak: row.streak,
    lastActiveDate: row.last_active_date,
  }
}

function taskToRow(userId: string, task: Task) {
  return {
    id: task.id,
    user_id: userId,
    title: task.title,
    description: task.description,
    priority: task.priority,
    due_date: task.dueDate,
    done: task.done,
    created_at: task.createdAt,
    completed_at: task.completedAt,
  }
}

function patchToRow(patch: TaskPatch) {
  const row: Record<string, unknown> = {}
  if (patch.title !== undefined) row.title = patch.title
  if (patch.description !== undefined) row.description = patch.description
  if (patch.priority !== undefined) row.priority = patch.priority
  if (patch.dueDate !== undefined) row.due_date = patch.dueDate
  if (patch.done !== undefined) row.done = patch.done
  if (patch.completedAt !== undefined) row.completed_at = patch.completedAt
  return row
}

export async function fetchState(client: SupabaseClient, userId: string): Promise<RemoteState> {
  const [tasksResult, gameResult] = await Promise.all([
    client
      .from('tasks')
      .select('id,user_id,title,description,priority,due_date,done,created_at,completed_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    client
      .from('gamification')
      .select('user_id,xp,awarded,streak,last_active_date,onboarded')
      .eq('user_id', userId)
      .maybeSingle(),
  ])

  if (tasksResult.error) fail(tasksResult.error, 'Не удалось загрузить задачи')
  if (gameResult.error) fail(gameResult.error, 'Не удалось загрузить геймификацию')

  const rows = (tasksResult.data ?? []) as TaskRow[]
  const gameRow = gameResult.data as GameRow | null

  return {
    tasks: rows.map(toTask),
    gamification: gameRow ? toGame(gameRow) : null,
    onboarded: Boolean(gameRow?.onboarded),
  }
}

/** Вставляет задачи; повторный вызов с теми же id безопасен. */
export async function insertTasks(
  client: SupabaseClient,
  userId: string,
  tasks: Task[],
): Promise<void> {
  if (tasks.length === 0) return
  const { error } = await client
    .from('tasks')
    .upsert(tasks.map((task) => taskToRow(userId, task)), {
      onConflict: 'user_id,id',
      ignoreDuplicates: true,
    })
  if (error) fail(error, 'Не удалось сохранить задачи')
}

export async function insertTask(
  client: SupabaseClient,
  userId: string,
  task: Task,
): Promise<void> {
  await insertTasks(client, userId, [task])
}

/**
 * Обновляет только свою задачу и проверяет, что строка реально изменилась:
 * PostgREST отвечает 204 и при 0 строк, из-за чего UI мог показать ложное «сохранено».
 */
export async function updateTaskRow(
  client: SupabaseClient,
  userId: string,
  id: string,
  patch: TaskPatch,
): Promise<void> {
  const row = patchToRow(patch)
  if (Object.keys(row).length === 0) return

  const { data, error } = await client
    .from('tasks')
    .update(row)
    .eq('user_id', userId)
    .eq('id', id)
    .select('id')

  if (error) fail(error, 'Не удалось обновить задачу')
  if (!data || data.length === 0) {
    throw new Error('Задача не найдена: возможно, её удалили в другой вкладке')
  }
}

/** Удаление идемпотентно: если строки уже нет, это не ошибка. */
export async function deleteTaskRow(
  client: SupabaseClient,
  userId: string,
  id: string,
): Promise<void> {
  const { error } = await client.from('tasks').delete().eq('user_id', userId).eq('id', id)
  if (error) fail(error, 'Не удалось удалить задачу')
}

export async function upsertGamification(
  client: SupabaseClient,
  userId: string,
  game: Gamification,
  onboarded?: boolean,
): Promise<void> {
  const row: Record<string, unknown> = {
    user_id: userId,
    xp: game.xp,
    awarded: game.awarded,
    streak: game.streak,
    last_active_date: game.lastActiveDate,
  }
  if (onboarded !== undefined) row.onboarded = onboarded

  const { error } = await client.from('gamification').upsert(row, { onConflict: 'user_id' })
  if (error) fail(error, 'Не удалось сохранить геймификацию')
}

export async function setOnboarded(client: SupabaseClient, userId: string): Promise<void> {
  const { error } = await client
    .from('gamification')
    .update({ onboarded: true })
    .eq('user_id', userId)
  if (error) fail(error, 'Не удалось завершить настройку аккаунта')
}
