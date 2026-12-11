import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { Editor } from '@tiptap/core'
import { NoteToolbar } from '../../src/components/notes/NoteToolbar'

interface ActiveState {
  bold?: boolean
  italic?: boolean
  heading?: 1 | 2 | 3
  fontSize?: string
  color?: string
  backgroundColor?: string
}

function makeEditor(active: ActiveState = {}) {
  const calls: Array<{ command: string; args: unknown[] }> = []
  const chain: Record<string, (...args: unknown[]) => unknown> = {}
  for (const command of [
    'focus',
    'toggleBold',
    'toggleItalic',
    'toggleHeading',
    'setFontSize',
    'unsetFontSize',
    'setColor',
    'unsetColor',
    'setBackgroundColor',
    'unsetBackgroundColor',
    'unsetAllMarks',
    'clearNodes',
    'undo',
    'redo',
  ]) {
    chain[command] = (...args: unknown[]) => {
      calls.push({ command, args })
      return chain
    }
  }
  chain.run = () => {
    calls.push({ command: 'run', args: [] })
    return true
  }

  const editor = {
    chain: () => chain,
    can: () => ({ undo: () => true, redo: () => true }),
    isActive: (name: string, attrs?: Record<string, unknown>) => {
      if (name === 'bold') return Boolean(active.bold)
      if (name === 'italic') return Boolean(active.italic)
      if (name === 'heading') return active.heading === attrs?.level
      if (name === 'textStyle') {
        if (attrs?.fontSize) return active.fontSize === attrs.fontSize
        if (attrs?.color) return active.color === attrs.color
        if (attrs?.backgroundColor) return active.backgroundColor === attrs.backgroundColor
      }
      return false
    },
    on: vi.fn(),
    off: vi.fn(),
  }

  return { editor: editor as unknown as Editor, calls }
}

describe('NoteToolbar', () => {
  it('включает полужирный и курсив', () => {
    const { editor, calls } = makeEditor()
    render(<NoteToolbar editor={editor} />)

    fireEvent.click(screen.getByRole('button', { name: 'Полужирный' }))
    fireEvent.click(screen.getByRole('button', { name: 'Курсив' }))

    expect(calls.map((call) => call.command)).toEqual(
      expect.arrayContaining(['toggleBold', 'toggleItalic']),
    )
  })

  it('включает нужный уровень заголовка', () => {
    const { editor, calls } = makeEditor()
    render(<NoteToolbar editor={editor} />)

    fireEvent.click(screen.getByRole('button', { name: 'Заголовок 2' }))

    expect(calls).toContainEqual({ command: 'toggleHeading', args: [{ level: 2 }] })
  })

  it('ставит кегль, цвет и хайлайт', () => {
    const { editor, calls } = makeEditor()
    render(<NoteToolbar editor={editor} />)

    fireEvent.click(screen.getByRole('button', { name: 'Размер: Крупный' }))
    fireEvent.click(screen.getByRole('button', { name: 'Цвет: Оранжевый' }))
    fireEvent.click(screen.getByRole('button', { name: 'Выделить: Розовый' }))

    expect(calls).toContainEqual({ command: 'setFontSize', args: ['18px'] })
    expect(calls).toContainEqual({ command: 'setColor', args: ['#B8431F'] })
    expect(calls).toContainEqual({ command: 'setBackgroundColor', args: ['#F7DEE2'] })
  })

  it('снимает активный формат повторным нажатием', () => {
    const { editor, calls } = makeEditor({ bold: true, color: '#B8431F' })
    render(<NoteToolbar editor={editor} />)

    fireEvent.click(screen.getByRole('button', { name: 'Полужирный' }))
    fireEvent.click(screen.getByRole('button', { name: 'Цвет: Оранжевый' }))

    expect(calls.map((call) => call.command)).toEqual(
      expect.arrayContaining(['toggleBold', 'unsetColor']),
    )
  })

  it('очищает форматирование', () => {
    const { editor, calls } = makeEditor()
    render(<NoteToolbar editor={editor} />)

    fireEvent.click(screen.getByRole('button', { name: 'Очистить форматирование' }))

    expect(calls.map((call) => call.command)).toEqual(
      expect.arrayContaining(['unsetAllMarks', 'clearNodes']),
    )
  })

  it('показывает активное состояние', () => {
    const { editor } = makeEditor({ bold: true })
    render(<NoteToolbar editor={editor} />)

    const bold = screen.getByRole('button', { name: 'Полужирный' })
    expect(bold.className).toContain('note-toolbar__button--active')
    expect(bold.getAttribute('aria-pressed')).toBe('true')
  })
})
