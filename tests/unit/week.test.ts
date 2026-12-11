import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { addWeeks, isCurrentWeek, startOfWeek, weekEnd, weekLabel } from '../../src/lib/week.ts'

describe('startOfWeek', () => {
  it('пятница попадает в понедельник той же недели', () => {
    assert.equal(startOfWeek(new Date(2026, 11, 11, 15, 0, 0)), '2026-12-07')
  })

  it('воскресенье относится к прошедшему понедельнику', () => {
    assert.equal(startOfWeek(new Date(2026, 11, 13, 23, 0, 0)), '2026-12-07')
  })

  it('понедельник остаётся собой', () => {
    assert.equal(startOfWeek(new Date(2026, 11, 7, 9, 0, 0)), '2026-12-07')
  })

  it('переходит через границу года', () => {
    assert.equal(startOfWeek(new Date(2026, 0, 1, 12, 0, 0)), '2025-12-29')
  })
})

describe('addWeeks и weekEnd', () => {
  it('сдвигает на неделю вперёд и назад', () => {
    assert.equal(addWeeks('2026-12-07', 1), '2026-12-14')
    assert.equal(addWeeks('2026-12-07', -1), '2026-11-30')
  })

  it('weekEnd — воскресенье той же недели', () => {
    assert.equal(weekEnd('2026-12-07'), '2026-12-13')
    assert.equal(weekEnd('2026-12-28'), '2027-01-03')
  })

  it('isCurrentWeek отличает текущую неделю от прошлой', () => {
    const current = startOfWeek()
    assert.equal(isCurrentWeek(current), true)
    assert.equal(isCurrentWeek(addWeeks(current, -1)), false)
  })
})

describe('weekLabel', () => {
  it('один месяц', () => {
    assert.equal(weekLabel('2026-12-07'), '7–13 декабря 2026')
  })

  it('разные месяцы одного года', () => {
    assert.equal(weekLabel('2026-11-30'), '30 ноября — 6 декабря 2026')
  })

  it('разные годы', () => {
    assert.equal(weekLabel('2026-12-28'), '28 декабря 2026 — 3 января 2027')
  })
})
