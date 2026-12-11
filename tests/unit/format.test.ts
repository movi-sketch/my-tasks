import { describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'
import { formatDate, formatIsoDateLocal, isOverdue, todayIso } from '../../src/format.ts'

describe('formatDate', () => {
  it('YYYY-MM-DD → ДД.ММ.ГГГГ', () => {
    assert.equal(formatDate('2026-12-11'), '11.12.2026')
  })

  it('пустая строка остаётся пустой', () => {
    assert.equal(formatDate(''), '')
  })

  it('неполная строка возвращается как есть', () => {
    assert.equal(formatDate('2026-12'), '2026-12')
  })
})

describe('formatIsoDateLocal', () => {
  it('дневное UTC-время — тот же локальный день', () => {
    assert.equal(formatIsoDateLocal('2026-12-11T10:00:00Z'), '11.12.2026')
  })

  it('поздний UTC-вечер переходит на следующий локальный день (Москва)', () => {
    assert.equal(formatIsoDateLocal('2026-12-11T22:30:00Z'), '12.12.2026')
  })

  it('невалидная строка возвращается как есть', () => {
    assert.equal(formatIsoDateLocal('не-дата'), 'не-дата')
  })
})

describe('isOverdue', () => {
  it('прошедшая дата у активной задачи — просрочено', () => {
    assert.equal(isOverdue('2000-01-01', false), true)
  })

  it('сегодняшний срок — не просрочено', () => {
    assert.equal(isOverdue(todayIso(), false), false)
  })

  it('будущий срок — не просрочено', () => {
    assert.equal(isOverdue('2999-01-01', false), false)
  })

  it('выполненная задача не бывает просроченной', () => {
    assert.equal(isOverdue('2000-01-01', true), false)
  })
})

describe('todayIso', () => {
  it('берёт локальный день, а не UTC-срез', () => {
    mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-11T22:30:00Z') })
    try {
      assert.equal(todayIso(), '2026-12-12')
    } finally {
      mock.timers.reset()
    }
  })

  it('дневное время остаётся тем же днём', () => {
    mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-11T10:00:00Z') })
    try {
      assert.equal(todayIso(), '2026-12-11')
    } finally {
      mock.timers.reset()
    }
  })
})
