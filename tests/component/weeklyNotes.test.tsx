import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { JSONContent } from '@tiptap/core'
import WeeklyNotesPage from '../../src/pages/WeeklyNotesPage'
import { addWeeks, startOfWeek } from '../../src/lib/week'

const mocks = vi.hoisted(() => ({
  fetchWeeklyNote: vi.fn(),
  saveWeeklyNote: vi.fn(),
}))

vi.mock('../../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}))

vi.mock('../../src/lib/supabase', () => ({
  requireSupabase: () => ({}),
}))

vi.mock('../../src/lib/weeklyNotes', () => ({
  fetchWeeklyNote: mocks.fetchWeeklyNote,
  saveWeeklyNote: mocks.saveWeeklyNote,
}))

vi.mock('../../src/components/notes/NoteEditor', () => ({
  NoteEditor: ({
    initialContent,
    onChange,
  }: {
    initialContent: JSONContent
    onChange: (content: JSONContent) => void
  }) => (
    <textarea
      data-testid="note-editor"
      defaultValue={
        (initialContent.content?.[0]?.content?.[0]?.text as string | undefined) ?? ''
      }
      onChange={(event) =>
        onChange({
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: event.target.value }],
            },
          ],
        })
      }
    />
  ),
}))

function note(text: string) {
  return {
    weekStart: startOfWeek(),
    content: {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
    } as JSONContent,
    updatedAt: '2026-12-11T10:00:00.000Z',
  }
}

describe('WeeklyNotesPage', () => {
  beforeEach(() => {
    mocks.fetchWeeklyNote.mockReset()
    mocks.saveWeeklyNote.mockReset()
    mocks.saveWeeklyNote.mockResolvedValue('2026-12-11T11:00:00.000Z')
  })

  it('загружает заметку текущей недели', async () => {
    mocks.fetchWeeklyNote.mockResolvedValue(note('Старая заметка'))

    render(<WeeklyNotesPage />)

    const editor = await screen.findByTestId('note-editor')
    expect((editor as HTMLTextAreaElement).value).toBe('Старая заметка')
    expect(mocks.fetchWeeklyNote).toHaveBeenCalledWith(
      expect.anything(),
      'user-1',
      startOfWeek(),
    )
  })

  it('переключает неделю и загружает её заметку', async () => {
    mocks.fetchWeeklyNote.mockResolvedValue(note('Текущая'))
    render(<WeeklyNotesPage />)
    await screen.findByTestId('note-editor')

    fireEvent.click(screen.getByRole('button', { name: 'Предыдущая неделя' }))

    await waitFor(() =>
      expect(mocks.fetchWeeklyNote).toHaveBeenLastCalledWith(
        expect.anything(),
        'user-1',
        addWeeks(startOfWeek(), -1),
      ),
    )
  })

  it('сохраняет изменения после паузы', async () => {
    mocks.fetchWeeklyNote.mockResolvedValue(note('Старая'))
    render(<WeeklyNotesPage />)

    const editor = await screen.findByTestId('note-editor')
    fireEvent.change(editor, { target: { value: 'Новая' } })

    await waitFor(() => expect(mocks.saveWeeklyNote).toHaveBeenCalled(), { timeout: 2500 })
    expect(mocks.saveWeeklyNote).toHaveBeenCalledWith(
      expect.anything(),
      'user-1',
      startOfWeek(),
      expect.objectContaining({ type: 'doc' }),
    )
  })
})
