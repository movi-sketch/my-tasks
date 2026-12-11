import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  applyCompletion,
  computeDailyProgress,
  displayStreak,
  emptyGamification,
  levelInfo,
  migrateGamification,
  type Gamification,
} from '../gamification'
import {
  deleteTaskRow,
  fetchState,
  insertTask,
  insertTasks,
  setOnboarded,
  updateTaskRow,
  upsertGamification,
} from '../lib/supabaseData'
import { requireSupabase } from '../lib/supabase'
import { createDemoState, readDemoState, writeDemoState } from '../mock'
import { seedTasks } from '../seed'
import { type StorageIssue } from '../storage'
import type { Task } from '../types'
import { useAuth } from './AuthContext'

export interface TaskInput {
  title: string
  description: string
  priority: Task['priority']
  dueDate: string | null
}

export interface RemovedTask {
  task: Task
  index: number
}

export interface ToggleOutcome {
  completed: boolean
  xpGained: number
  levelUp: number | null
}

export interface GamificationView {
  xp: number
  level: number
  xpIntoLevel: number
  xpForNext: number
  streak: number
  streakActive: boolean
  percent: number
  doneToday: number
  active: number
  totalToday: number
  caption: string
}

interface TasksContextValue {
  tasks: Task[]
  gamification: GamificationView
  storageIssue: StorageIssue | null
  dismissStorageIssue: () => void
  getTask: (id: string) => Task | undefined
  addTask: (input: TaskInput) => Promise<Task>
  updateTask: (id: string, patch: Partial<TaskInput>) => Promise<void>
  toggleTask: (id: string) => Promise<ToggleOutcome>
  removeTask: (id: string) => Promise<RemovedTask | null>
  restoreTask: (removed: RemovedTask) => Promise<void>
}

const EMPTY_OUTCOME: ToggleOutcome = { completed: false, xpGained: 0, levelUp: null }

function client() {
  return requireSupabase()
}

const TasksContext = createContext<TasksContextValue | null>(null)

export function TasksProvider({ children }: { children: ReactNode }) {
  const { user, isDemo } = useAuth()
  const userId = user?.id ?? null

  const [tasks, setTasks] = useState<Task[]>([])
  const [game, setGame] = useState<Gamification>(emptyGamification())
  const [storageIssue, setStorageIssue] = useState<StorageIssue | null>(null)
  const [loading, setLoading] = useState(true)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!userId) {
      setLoading(false)
      setReady(false)
      return
    }

    setLoading(true)
    setReady(false)

    // Демо-режим: задачи и геймификация живут в sessionStorage, Supabase не вызывается.
    if (isDemo) {
      const stored = readDemoState()
      const next = stored ?? createDemoState()
      setTasks(next.tasks)
      setGame(next.gamification)
      setStorageIssue(null)
      setLoading(false)
      setReady(true)
      return
    }

    ;(async () => {
      try {
        const remote = await fetchState(client(), userId)
        let nextTasks = remote.tasks
        let nextGame = remote.gamification

        if (!nextGame) {
          nextGame = migrateGamification(nextTasks)
          await upsertGamification(client(), userId, nextGame, false)
        }

        if (!remote.onboarded) {
          const hasProgress = nextGame.xp > 0 || nextGame.streak > 0
          if (nextTasks.length === 0 && !hasProgress) {
            // Старые todo.v1.* не импортируем: они остаются в браузере,
            // новый аккаунт начинается с демо-набора в Supabase.
            nextTasks = seedTasks()
            nextGame = migrateGamification(nextTasks)
            await insertTasks(client(), userId, nextTasks)
            await upsertGamification(client(), userId, nextGame, false)
          }
          await setOnboarded(client(), userId)
        }

        if (cancelled) return
        setTasks(nextTasks)
        setGame(nextGame)
        setStorageIssue(null)
        setLoading(false)
        setReady(true)
      } catch (cause) {
        if (cancelled) return
        const message = cause instanceof Error ? cause.message : ''
        setStorageIssue(
          message.includes('Supabase не настроен') ? 'not-configured' : 'unavailable',
        )
        setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [userId, isDemo])

  // Демо-режим сохраняется в sessionStorage; реальные данные пишутся в Supabase точечно.
  useEffect(() => {
    if (!ready || !isDemo) return
    writeDemoState(tasks, game)
  }, [tasks, game, isDemo, ready])

  const dismissStorageIssue = useCallback(() => setStorageIssue(null), [])

  const runWrite = useCallback(async <T,>(operation: () => Promise<T>): Promise<T> => {
    try {
      return await operation()
    } catch (cause) {
      setStorageIssue('write-failed')
      throw cause
    }
  }, [])

  const addTask = useCallback(
    async (input: TaskInput): Promise<Task> => {
      const task: Task = {
        id: crypto.randomUUID(),
        title: input.title.trim(),
        description: input.description.trim(),
        priority: input.priority,
        dueDate: input.dueDate,
        done: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
      }

      if (isDemo) {
        setTasks((prev) => [task, ...prev])
        return task
      }
      if (!userId) throw new Error('Нет активного пользователя')

      // Успех фиксируется только после ответа Supabase.
      await runWrite(() => insertTask(client(), userId, task))
      setTasks((prev) => [task, ...prev])
      return task
    },
    [isDemo, userId, runWrite],
  )

  const updateTask = useCallback(
    async (id: string, patch: Partial<TaskInput>): Promise<void> => {
      if (isDemo) {
        setTasks((prev) => prev.map((task) => (task.id === id ? { ...task, ...patch } : task)))
        return
      }
      if (!userId) throw new Error('Нет активного пользователя')

      await runWrite(() => updateTaskRow(client(), userId, id, patch))
      setTasks((prev) => prev.map((task) => (task.id === id ? { ...task, ...patch } : task)))
    },
    [isDemo, userId, runWrite],
  )

  const toggleTask = useCallback(
    async (id: string): Promise<ToggleOutcome> => {
      const task = tasks.find((item) => item.id === id)
      if (!task) return EMPTY_OUTCOME

      if (task.done) {
        if (isDemo) {
          setTasks((prev) =>
            prev.map((item) =>
              item.id === id ? { ...item, done: false, completedAt: null } : item,
            ),
          )
        } else {
          if (!userId) throw new Error('Нет активного пользователя')
          await runWrite(() => updateTaskRow(client(), userId, id, { done: false, completedAt: null }))
          setTasks((prev) =>
            prev.map((item) =>
              item.id === id ? { ...item, done: false, completedAt: null } : item,
            ),
          )
        }
        return { completed: false, xpGained: 0, levelUp: null }
      }

      const result = applyCompletion(game, task)
      const completedAt = new Date().toISOString()

      if (isDemo) {
        setTasks((prev) =>
          prev.map((item) => (item.id === id ? { ...item, done: true, completedAt } : item)),
        )
        setGame(result.game)
      } else {
        if (!userId) throw new Error('Нет активного пользователя')
        await runWrite(() => updateTaskRow(client(), userId, id, { done: true, completedAt }))
        try {
          await runWrite(() => upsertGamification(client(), userId, result.game))
        } catch (cause) {
          // Задача и геймификация пишутся двумя запросами: если XP не сохранился,
          // откатываем задачу, чтобы не оставлять «выполнено» без награды.
          try {
            await updateTaskRow(client(), userId, id, { done: false, completedAt: null })
          } catch {
            // Откат не удался: покажем исходную ошибку, состояние обновится после F5.
          }
          throw cause
        }
        setTasks((prev) =>
          prev.map((item) => (item.id === id ? { ...item, done: true, completedAt } : item)),
        )
        setGame(result.game)
      }

      return { completed: true, xpGained: result.xpGained, levelUp: result.levelUp }
    },
    [tasks, game, isDemo, userId, runWrite],
  )

  const removeTask = useCallback(
    async (id: string): Promise<RemovedTask | null> => {
      const index = tasks.findIndex((task) => task.id === id)
      if (index === -1) return null
      const removed = { task: tasks[index], index }

      if (isDemo) {
        setTasks((prev) => prev.filter((task) => task.id !== id))
        return removed
      }
      if (!userId) throw new Error('Нет активного пользователя')

      await runWrite(() => deleteTaskRow(client(), userId, id))
      setTasks((prev) => prev.filter((task) => task.id !== id))
      return removed
    },
    [tasks, isDemo, userId, runWrite],
  )

  const restoreTask = useCallback(
    async (removed: RemovedTask): Promise<void> => {
      if (isDemo) {
        setTasks((prev) => {
          if (prev.some((task) => task.id === removed.task.id)) return prev
          const next = [...prev]
          next.splice(Math.min(removed.index, next.length), 0, removed.task)
          return next
        })
        return
      }
      if (!userId) throw new Error('Нет активного пользователя')

      await runWrite(() => insertTask(client(), userId, removed.task))
      setTasks((prev) => {
        if (prev.some((task) => task.id === removed.task.id)) return prev
        const next = [...prev]
        next.splice(Math.min(removed.index, next.length), 0, removed.task)
        return next
      })
    },
    [isDemo, userId, runWrite],
  )

  const getTask = useCallback((id: string) => tasks.find((task) => task.id === id), [tasks])

  const gamification = useMemo<GamificationView>(() => {
    const progress = computeDailyProgress(tasks)
    const level = levelInfo(game.xp)
    const streak = displayStreak(game)

    return {
      ...progress,
      xp: game.xp,
      ...level,
      streak,
      streakActive: streak > 0,
    }
  }, [tasks, game])

  const value = useMemo<TasksContextValue>(
    () => ({
      tasks,
      gamification,
      storageIssue,
      dismissStorageIssue,
      getTask,
      addTask,
      updateTask,
      toggleTask,
      removeTask,
      restoreTask,
    }),
    [
      tasks,
      gamification,
      storageIssue,
      dismissStorageIssue,
      getTask,
      addTask,
      updateTask,
      toggleTask,
      removeTask,
      restoreTask,
    ],
  )

  if (loading) {
    return (
      <div className="page">
        <p className="page__subtitle">Загрузка задач…</p>
      </div>
    )
  }

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
}

export function useTasks(): TasksContextValue {
  const context = useContext(TasksContext)
  if (!context) throw new Error('useTasks должен использоваться внутри TasksProvider')
  return context
}
