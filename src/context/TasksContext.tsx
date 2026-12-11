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
import { createDemoState, readDemoState, writeDemoState } from '../mock'
import { seedTasks } from '../seed'
import {
  backupLocalSnapshot,
  clearLocalSnapshot,
  readLocalSnapshot,
  type StorageIssue,
} from '../storage'
import type { Task } from '../types'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'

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
  addTask: (input: TaskInput) => Task
  updateTask: (id: string, patch: Partial<TaskInput>) => void
  toggleTask: (id: string) => ToggleOutcome
  removeTask: (id: string) => RemovedTask | null
  restoreTask: (removed: RemovedTask) => void
}

const EMPTY_OUTCOME: ToggleOutcome = { completed: false, xpGained: 0, levelUp: null }

const TasksContext = createContext<TasksContextValue | null>(null)

export function TasksProvider({ children }: { children: ReactNode }) {
  const { user, isDemo } = useAuth()
  const { showToast } = useToast()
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
        const remote = await fetchState(userId)
        let nextTasks = remote.tasks
        let nextGame = remote.gamification
        let imported = false

        if (!nextGame) {
          nextGame = migrateGamification(nextTasks)
          await upsertGamification(userId, nextGame, false)
        }

        if (!remote.onboarded) {
          const hasProgress = nextGame.xp > 0 || nextGame.streak > 0
          if (nextTasks.length === 0 && !hasProgress) {
            const local = readLocalSnapshot()
            if (local) {
              nextTasks = local.tasks
              nextGame = local.gamification ?? migrateGamification(nextTasks)
              await insertTasks(userId, nextTasks)
              await upsertGamification(userId, nextGame, false)
              backupLocalSnapshot()
              clearLocalSnapshot()
              imported = true
            } else {
              nextTasks = seedTasks()
              nextGame = migrateGamification(nextTasks)
              await insertTasks(userId, nextTasks)
              await upsertGamification(userId, nextGame, false)
            }
          }
          await setOnboarded(userId)
        }

        if (cancelled) return
        setTasks(nextTasks)
        setGame(nextGame)
        setStorageIssue(null)
        setLoading(false)
        setReady(true)
        if (imported) showToast('Локальные задачи перенесены в аккаунт')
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
  }, [userId, isDemo, showToast])

  // Демо-режим сохраняется в sessionStorage; реальные данные пишутся в Supabase точечно.
  useEffect(() => {
    if (!ready || !isDemo) return
    writeDemoState(tasks, game)
  }, [tasks, game, isDemo, ready])

  const dismissStorageIssue = useCallback(() => setStorageIssue(null), [])

  const reportWriteError = useCallback(() => setStorageIssue('write-failed'), [])

  const addTask = useCallback(
    (input: TaskInput): Task => {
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
      setTasks((prev) => [task, ...prev])
      if (!isDemo && userId) {
        insertTask(userId, task).catch(reportWriteError)
      }
      return task
    },
    [isDemo, userId, reportWriteError],
  )

  const updateTask = useCallback(
    (id: string, patch: Partial<TaskInput>) => {
      setTasks((prev) => prev.map((task) => (task.id === id ? { ...task, ...patch } : task)))
      if (!isDemo && userId) {
        updateTaskRow(id, patch).catch(reportWriteError)
      }
    },
    [isDemo, userId, reportWriteError],
  )

  const toggleTask = useCallback(
    (id: string): ToggleOutcome => {
      const task = tasks.find((item) => item.id === id)
      if (!task) return EMPTY_OUTCOME

      if (task.done) {
        setTasks((prev) =>
          prev.map((item) => (item.id === id ? { ...item, done: false, completedAt: null } : item)),
        )
        if (!isDemo && userId) {
          updateTaskRow(id, { done: false, completedAt: null }).catch(reportWriteError)
        }
        return { completed: false, xpGained: 0, levelUp: null }
      }

      const result = applyCompletion(game, task)
      const completedAt = new Date().toISOString()
      setTasks((prev) =>
        prev.map((item) => (item.id === id ? { ...item, done: true, completedAt } : item)),
      )
      setGame(result.game)
      if (!isDemo && userId) {
        updateTaskRow(id, { done: true, completedAt }).catch(reportWriteError)
        upsertGamification(userId, result.game).catch(reportWriteError)
      }

      return { completed: true, xpGained: result.xpGained, levelUp: result.levelUp }
    },
    [tasks, game, isDemo, userId, reportWriteError],
  )

  const removeTask = useCallback(
    (id: string): RemovedTask | null => {
      const index = tasks.findIndex((task) => task.id === id)
      if (index === -1) return null
      const removed = { task: tasks[index], index }
      setTasks((prev) => prev.filter((task) => task.id !== id))
      if (!isDemo && userId) {
        deleteTaskRow(id).catch(reportWriteError)
      }
      return removed
    },
    [tasks, isDemo, userId, reportWriteError],
  )

  const restoreTask = useCallback(
    (removed: RemovedTask) => {
      setTasks((prev) => {
        if (prev.some((task) => task.id === removed.task.id)) return prev
        const next = [...prev]
        next.splice(Math.min(removed.index, next.length), 0, removed.task)
        return next
      })
      if (!isDemo && userId) {
        insertTask(userId, removed.task).catch(reportWriteError)
      }
    },
    [isDemo, userId, reportWriteError],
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
