import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { NoteEditor } from '../../src/components/notes/NoteEditor'

describe('NoteEditor', () => {
  it('монтирует TipTap и показывает placeholder пустой заметки', () => {
    render(
      <NoteEditor
        initialContent={{ type: 'doc', content: [{ type: 'paragraph' }] }}
        onChange={vi.fn()}
        onBlur={vi.fn()}
      />,
    )

    expect(document.querySelector('.ProseMirror')).not.toBeNull()
    expect(screen.getByText('Начните заметку за эту неделю…')).toBeTruthy()
  })
})
