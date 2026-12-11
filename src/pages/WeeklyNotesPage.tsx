import { useCallback, useEffect, useRef, useState } from 'react'
import type { JSONContent } from '@tiptap/core'
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react'
import { NoteEditor } from '../components/notes/NoteEditor'
import { useAuth } from '../context/AuthContext'
import { requireSupabase } from '../lib/supabase'
import { addWeeks, isCurrentWeek, startOfWeek, weekLabel } from '../lib/week'
import { fetchWeeklyNote, saveWeeklyNote } from '../lib/weeklyNotes'

const EMPTY_DOC: JSONContent = { type: 'doc', content: [{ type: 'paragraph' }] }
const AUTOSAVE_DELAY = 800

type SaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error'

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

export default function WeeklyNotesPage() {
  const { isDemo } = useAuth()

  if (isDemo) {
    return (
      <main className="page page--notes">
        <header className="notes-header">
          <h1 className="page__title notes-header__title">Заметки</h1>
        </header>
        <p className="page__subtitle">
          Заметки сохраняются в аккаунте. В демо-режиме доступны только задачи.
        </p>
      </main>
    )
  }

  return <WeeklyNotesContent />
}

function WeeklyNotesContent() {
  const { user } = useAuth()
  const userId = user?.id
  const [weekStart, setWeekStart] = useState(() => startOfWeek())
  const [initialContent, setInitialContent] = useState<JSONContent>(EMPTY_DOC)
  const [editorKey, setEditorKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [loadNonce, setLoadNonce] = useState(0)
  const [status, setStatus] = useState<SaveStatus>('idle')
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [saveError, setSaveError] = useState('')

  const weekRef = useRef(weekStart)
  const latestContent = useRef<JSONContent | null>(null)
  const timerRef = useRef<number | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const flushSave = useCallback(async (): Promise<boolean> => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }

    const content = latestContent.current
    if (!content || !userId) return true
    latestContent.current = null

    const week = weekRef.current
    setStatus('saving')
    setSaveError('')

    try {
      const updatedAt = await saveWeeklyNote(requireSupabase(), userId, week, content)
      if (!mountedRef.current || weekRef.current !== week) return false
      setSavedAt(updatedAt)
      setStatus('saved')
      return true
    } catch (cause) {
      if (!mountedRef.current || weekRef.current !== week) return false
      latestContent.current = content
      setStatus('error')
      setSaveError(cause instanceof Error ? cause.message : 'Не удалось сохранить заметку')
      return false
    }
  }, [userId])

  const scheduleSave = useCallback(
    (content: JSONContent) => {
      latestContent.current = content
      setStatus('pending')
      if (timerRef.current) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        void flushSave()
      }, AUTOSAVE_DELAY)
    },
    [flushSave],
  )

  useEffect(() => {
    if (!userId) return

    let cancelled = false
    setLoading(true)
    setLoadError('')
    setStatus('idle')
    setSaveError('')
    setSavedAt(null)
    latestContent.current = null

    fetchWeeklyNote(requireSupabase(), userId, weekStart)
      .then((note) => {
        if (cancelled) return
        setInitialContent(note?.content ?? EMPTY_DOC)
        setSavedAt(note?.updatedAt ?? null)
        setEditorKey((key) => key + 1)
        setLoading(false)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setLoadError(cause instanceof Error ? cause.message : 'Не удалось загрузить заметку')
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [userId, weekStart, loadNonce])

  const changeWeek = async (delta: number) => {
    const saved = await flushSave()
    if (!saved) return
    const next = addWeeks(weekRef.current, delta)
    if (delta > 0 && next > startOfWeek()) return
    weekRef.current = next
    setWeekStart(next)
  }

  const nextDisabled = isCurrentWeek(weekStart)
  const statusText =
    status === 'pending' || status === 'saving'
      ? 'Сохранение…'
      : status === 'saved' && savedAt
        ? `Сохранено в ${timeLabel(savedAt)}`
        : ''

  return (
    <main className="page page--notes">
      <header className="notes-header">
        <h1 className="page__title notes-header__title">Заметки</h1>
        <div className="notes-week">
          <button
            type="button"
            className="week-switcher__button"
            aria-label="Предыдущая неделя"
            title="Предыдущая неделя"
            onClick={() => void changeWeek(-1)}
          >
            <ChevronLeft size={18} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <p className="notes-week__label" aria-live="polite">
            {weekLabel(weekStart)}
          </p>
          <button
            type="button"
            className="week-switcher__button"
            aria-label="Следующая неделя"
            title="Следующая неделя"
            disabled={nextDisabled}
            onClick={() => void changeWeek(1)}
          >
            <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      </header>

      {loading ? (
        <p className="page__subtitle">Загрузка заметки…</p>
      ) : loadError ? (
        <div className="card">
          <p className="confirm__text">{loadError}</p>
          <div className="card__actions">
            <button
              type="button"
              className="note-retry"
              onClick={() => setLoadNonce((value) => value + 1)}
            >
              <RotateCw size={14} strokeWidth={1.8} aria-hidden="true" />
              Повторить
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="note-card">
            <NoteEditor
              key={editorKey}
              initialContent={initialContent}
              onChange={scheduleSave}
              onBlur={() => void flushSave()}
            />
          </div>

          <div className="note-status" aria-live="polite">
            {status === 'error' ? (
              <>
                <span className="note-status__error">
                  {saveError || 'Не удалось сохранить заметку'}
                </span>
                <button
                  type="button"
                  className="note-retry"
                  onClick={() => void flushSave()}
                >
                  <RotateCw size={14} strokeWidth={1.8} aria-hidden="true" />
                  Повторить
                </button>
              </>
            ) : (
              <span>{statusText}</span>
            )}
          </div>
        </>
      )}
    </main>
  )
}
