import { useEffect, useReducer } from 'react'
import type { Editor } from '@tiptap/core'
import {
  Bold,
  Eraser,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Redo2,
  Undo2,
} from 'lucide-react'
import { NOTE_FONT_SIZES, NOTE_HIGHLIGHTS, NOTE_TEXT_COLORS } from '../../lib/noteStyles'

interface NoteToolbarProps {
  editor: Editor | null
}

const HEADINGS = [
  { level: 1 as const, label: 'Заголовок 1', Icon: Heading1 },
  { level: 2 as const, label: 'Заголовок 2', Icon: Heading2 },
  { level: 3 as const, label: 'Заголовок 3', Icon: Heading3 },
]

export function NoteToolbar({ editor }: NoteToolbarProps) {
  const [, force] = useReducer((value: number) => value + 1, 0)

  useEffect(() => {
    if (!editor) return
    const update = () => force()
    editor.on('transaction', update)
    editor.on('selectionUpdate', update)
    return () => {
      editor.off('transaction', update)
      editor.off('selectionUpdate', update)
    }
  }, [editor])

  if (!editor) return null

  const run = (command: () => boolean) => {
    command()
    force()
  }

  return (
    <div className="note-toolbar" role="toolbar" aria-label="Форматирование заметки">
      <div className="note-toolbar__group">
        <button
          type="button"
          className="note-toolbar__button"
          title="Отменить"
          aria-label="Отменить"
          disabled={!editor.can().undo()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => run(() => editor.chain().focus().undo().run())}
        >
          <Undo2 size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="note-toolbar__button"
          title="Повторить"
          aria-label="Повторить"
          disabled={!editor.can().redo()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => run(() => editor.chain().focus().redo().run())}
        >
          <Redo2 size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      <div className="note-toolbar__group">
        <button
          type="button"
          className={`note-toolbar__button${editor.isActive('bold') ? ' note-toolbar__button--active' : ''}`}
          title="Полужирный"
          aria-label="Полужирный"
          aria-pressed={editor.isActive('bold')}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => run(() => editor.chain().focus().toggleBold().run())}
        >
          <Bold size={16} strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`note-toolbar__button${editor.isActive('italic') ? ' note-toolbar__button--active' : ''}`}
          title="Курсив"
          aria-label="Курсив"
          aria-pressed={editor.isActive('italic')}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => run(() => editor.chain().focus().toggleItalic().run())}
        >
          <Italic size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div className="note-toolbar__group">
        {HEADINGS.map(({ level, label, Icon }) => {
          const active = editor.isActive('heading', { level })
          return (
            <button
              key={level}
              type="button"
              className={`note-toolbar__button${active ? ' note-toolbar__button--active' : ''}`}
              title={label}
              aria-label={label}
              aria-pressed={active}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => run(() => editor.chain().focus().toggleHeading({ level }).run())}
            >
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
            </button>
          )
        })}
      </div>

      <div className="note-toolbar__group">
        {NOTE_FONT_SIZES.map((size) => {
          const active = editor.isActive('textStyle', { fontSize: size.value })
          return (
            <button
              key={size.value}
              type="button"
              className={`note-toolbar__button note-toolbar__size${active ? ' note-toolbar__button--active' : ''}`}
              title={`Размер: ${size.label}`}
              aria-label={`Размер: ${size.label}`}
              aria-pressed={active}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() =>
                run(() =>
                  active
                    ? editor.chain().focus().unsetFontSize().run()
                    : editor.chain().focus().setFontSize(size.value).run(),
                )
              }
            >
              {size.value.replace('px', '')}
            </button>
          )
        })}
      </div>

      <div className="note-toolbar__group">
        {NOTE_TEXT_COLORS.map((color) => {
          const active = editor.isActive('textStyle', { color: color.value })
          return (
            <button
              key={color.value}
              type="button"
              className={`note-toolbar__swatch${active ? ' note-toolbar__swatch--active' : ''}`}
              title={`Цвет: ${color.label}`}
              aria-label={`Цвет: ${color.label}`}
              aria-pressed={active}
              style={{ background: color.value }}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() =>
                run(() =>
                  active
                    ? editor.chain().focus().unsetColor().run()
                    : editor.chain().focus().setColor(color.value).run(),
                )
              }
            />
          )
        })}
      </div>

      <div className="note-toolbar__group">
        {NOTE_HIGHLIGHTS.map((color) => {
          const active = editor.isActive('textStyle', { backgroundColor: color.value })
          return (
            <button
              key={color.value}
              type="button"
              className={`note-toolbar__swatch${active ? ' note-toolbar__swatch--active' : ''}`}
              title={`Выделить: ${color.label}`}
              aria-label={`Выделить: ${color.label}`}
              aria-pressed={active}
              style={{ background: color.value }}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() =>
                run(() =>
                  active
                    ? editor.chain().focus().unsetBackgroundColor().run()
                    : editor.chain().focus().setBackgroundColor(color.value).run(),
                )
              }
            />
          )
        })}
      </div>

      <div className="note-toolbar__group">
        <button
          type="button"
          className="note-toolbar__button"
          title="Очистить форматирование"
          aria-label="Очистить форматирование"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => run(() => editor.chain().focus().unsetAllMarks().clearNodes().run())}
        >
          <Eraser size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
