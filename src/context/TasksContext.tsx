import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api } from '../api'
import {
  applyCompletion,
  computeDailyProgress,
  displayStreak,
  emptyGamification,
  levelInfo,
  migrateGamification,
  type Gamification,
} from '../gamification'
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

  const [tasks, setTasks] = useState<Task[]>([])
  const [game, setGame] = useState<Gamification>(emptyGamification())
  const [storageIssue, setStorageIssue] = useState<StorageIssue | null>(null)
  const [loading, setLoading] = useState(true)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!user) {
      setLoading(false)
      return
    }

    setLoading(true)
    setReady(false)

    // Демо-режим: задачи и геймификация живут в sessionStorage, сервер не вызывается.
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
        const remote = await api.getState()
        let nextTasks = remote.tasks
        let nextGame = remote.gamification
        let imported = false

        if (nextTasks.length === 0 && !nextGame) {
          const local = readLocalSnapshot()
          if (local) {
            nextTasks = local.tasks
            nextGame = local.gamification ?? migrateGamification(local.tasks)
            await api.saveState(nextTasks, nextGame)
            backupLocalSnapshot()
            clearLocalSnapshot()
            imported = true
          } else {
            nextTasks = seedTasks()
            nextGame = migrateGamification(nextTasks)
            await api.saveState(nextTasks, nextGame)
          }
        } else if (!nextGame) {
          nextGame = migrateGamification(nextTasks)
          await api.saveState(nextTasks, nextGame)
        }

        if (cancelled) return
        setTasks(nextTasks)
        setGame(nextGame)
        setStorageIssue(null)
        setLoading(false)
        setReady(true)
        if (imported) showToast('Локальные задачи перенесены в аккаунт')
      } catch {
        if (cancelled) return
        setStorageIssue('unavailable')
        setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [user, isDemo, showToast])

  useEffect(() => {
    if (!ready) return
    if (isDemo) {
      writeDemoState(tasks, game)
      return
    }
    api.saveState(tasks, game).catch(() => setStorageIssue('write-failed'))
  }, [tasks, game, isDemo, ready])

  const dismissStorageIssue = useCallback(() => setStorageIssue(null), [])

  const addTask = useCallback((input: TaskInput): Task => {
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
    return task
  }, [])

  const updateTask = useCallback((id: string, patch: Partial<TaskInput>) => {
    setTasks((prev) => prev.map((task) => (task.id === id ? { ...task, ...patch } : task)))
  }, [])

  const toggleTask = useCallback(
    (id: string): ToggleOutcome => {
      const task = tasks.find((item) => item.id === id)
      if (!task) return EMPTY_OUTCOME

      if (task.done) {
        setTasks((prev) =>
          prev.map((item) => (item.id === id ? { ...item, done: false, completedAt: null } : item)),
        )
        return { completed: false, xpGained: 0, levelUp: null }
      }

      const result = applyCompletion(game, task)
      const completedAt = new Date().toISOString()
      setTasks((prev) =>
        prev.map((item) => (item.id === id ? { ...item, done: true, completedAt } : item)),
      )
      setGame(result.game)

      return { completed: true, xpGained: result.xpGained, levelUp: result.levelUp }
    },
    [tasks, game],
  )

  const removeTask = useCallback(
    (id: string): RemovedTask | null => {
      const index = tasks.findIndex((task) => task.id === id)
      if (index === -1) return null
      const removed = { task: tasks[index], index }
      setTasks((prev) => prev.filter((task) => task.id !== id))
      return removed
    },
    [tasks],
  )

  const restoreTask = useCallback((removed: RemovedTask) => {
    setTasks((prev) => {
      if (prev.some((task) => task.id === removed.task.id)) return prev
      const next = [...prev]
      next.splice(Math.min(removed.index, next.length), 0, removed.task)
      return next
    })
  }, [])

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
