import { useEffect, useRef, useState } from 'react'
import type { JSONContent } from '@tiptap/core'
import { TextStyleKit } from '@tiptap/extension-text-style'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { NoteToolbar } from './NoteToolbar'

interface NoteEditorProps {
  initialContent: JSONContent
  onChange: (content: JSONContent) => void
  onBlur: () => void
}

export function NoteEditor({ initialContent, onChange, onBlur }: NoteEditorProps) {
  const onChangeRef = useRef(onChange)
  const onBlurRef = useRef(onBlur)
  const [empty, setEmpty] = useState(true)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    onBlurRef.current = onBlur
  }, [onBlur])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      TextStyleKit,
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class: 'note-editor__content',
        'aria-label': 'Текст заметки за неделю',
      },
    },
    onUpdate: ({ editor: current }) => {
      setEmpty(current.isEmpty)
      onChangeRef.current(current.getJSON())
    },
    onBlur: () => {
      onBlurRef.current()
    },
  })

  useEffect(() => {
    if (editor) setEmpty(editor.isEmpty)
  }, [editor])

  return (
    <div className="note-editor">
      <NoteToolbar editor={editor} />
      <div className="note-editor__body">
        {editor && empty && (
          <p className="note-placeholder">Начните заметку за эту неделю…</p>
        )}
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
