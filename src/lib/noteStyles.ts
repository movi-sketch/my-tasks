/** Фиксированные палитры заметки: только существующие токены DESIGN. */

export interface NoteColor {
  label: string
  value: string
}

export const NOTE_TEXT_COLORS: NoteColor[] = [
  { label: 'Чернила', value: '#141210' },
  { label: 'Серый', value: '#5F5B54' },
  { label: 'Оранжевый', value: '#B8431F' },
  { label: 'Малиновый', value: '#C2264A' },
]

export const NOTE_HIGHLIGHTS: NoteColor[] = [
  { label: 'Розовый', value: '#F7DEE2' },
  { label: 'Голубой', value: '#E4E7FA' },
  { label: 'Мятный', value: '#D9F4E8' },
  { label: 'Горчичный', value: '#F1E5CB' },
  { label: 'Персиковый', value: '#F7C6B0' },
]

export const NOTE_FONT_SIZES: NoteColor[] = [
  { label: 'Мелкий', value: '13px' },
  { label: 'Обычный', value: '15px' },
  { label: 'Крупный', value: '18px' },
  { label: 'Крупнее', value: '24px' },
]
