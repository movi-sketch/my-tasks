import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  applyCompletion,
  computeDailyProgress,
  dateKeyOffset,
  displayStreak,
  emptyGamification,
  formatStreakDays,
  levelInfo,
  localDateKey,
  migrateGamification,
  normalizeGamification,
  pointsFor,
  yesterdayKey,
  type Gamification,
} from '../../src/gamification.ts'
import type { Task } from '../../src/types.ts'

const TODAY = '2026-12-11'

/** ISO-время локального полудня: localDateKey вернёт ровно этот день. */
function localNoon(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day, 12, 0, 0, 0).toISOString()
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    title: 'Задача',
    description: '',
    priority: 'normal',
    dueDate: null,
    done: false,
    createdAt: '2026-12-11T09:00:00.000Z',
    completedAt: null,
    ...overrides,
  }
}

function makeGame(overrides: Partial<Gamification> = {}): Gamification {
  return { ...emptyGamification(), ...overrides }
}

describe('levelInfo', () => {
  it('0 XP — уровень 1, шкала 0 из 100', () => {
    assert.deepEqual(levelInfo(0), { level: 1, xpIntoLevel: 0, xpForNext: 100 })
  })

  it('99 XP — ещё уровень 1', () => {
    assert.deepEqual(levelInfo(99), { level: 1, xpIntoLevel: 99, xpForNext: 100 })
  })

  it('100 XP — уровень 2, шкала начинается с нуля', () => {
    assert.deepEqual(levelInfo(100), { level: 2, xpIntoLevel: 0, xpForNext: 100 })
  })

  it('250 XP — уровень 3, 50 из 100', () => {
    assert.deepEqual(levelInfo(250), { level: 3, xpIntoLevel: 50, xpForNext: 100 })
  })

  it('отрицательный и NaN XP не ломают уровень', () => {
    assert.deepEqual(levelInfo(-10), { level: 1, xpIntoLevel: 0, xpForNext: 100 })
    assert.deepEqual(levelInfo(Number.NaN), { level: 1, xpIntoLevel: 0, xpForNext: 100 })
  })

  it('дробный XP округляется вниз', () => {
    assert.deepEqual(levelInfo(150.9), { level: 2, xpIntoLevel: 50, xpForNext: 100 })
  })
})

describe('pointsFor', () => {
  it('низкий 5, обычный 10, высокий 20', () => {
    assert.equal(pointsFor('low'), 5)
    assert.equal(pointsFor('normal'), 10)
    assert.equal(pointsFor('high'), 20)
  })
})

describe('applyCompletion', () => {
  it('первое закрытие начисляет XP и запоминает задачу', () => {
    const result = applyCompletion(makeGame(), makeTask(), TODAY)
    assert.equal(result.xpGained, 10)
    assert.equal(result.game.xp, 10)
    assert.deepEqual(result.game.awarded, { 'task-1': 10 })
    assert.equal(result.levelUp, null)
  })

  it('повторное закрытие той же задачи не даёт XP второй раз', () => {
    const game = makeGame({ xp: 10, awarded: { 'task-1': 10 } })
    const result = applyCompletion(game, makeTask(), TODAY)
    assert.equal(result.xpGained, 0)
    assert.equal(result.game.xp, 10)
    assert.deepEqual(result.game.awarded, { 'task-1': 10 })
  })

  it('переход на новый уровень возвращает его номер', () => {
    const result = applyCompletion(makeGame({ xp: 95 }), makeTask(), TODAY)
    assert.equal(result.game.xp, 105)
    assert.equal(result.levelUp, 2)
  })

  it('без перехода уровня levelUp = null', () => {
    const result = applyCompletion(makeGame({ xp: 0 }), makeTask({ priority: 'high' }), TODAY)
    assert.equal(result.xpGained, 20)
    assert.equal(result.levelUp, null)
  })

  it('серия не растёт при втором закрытии в тот же день', () => {
    const game = makeGame({ streak: 3, lastActiveDate: TODAY })
    const result = applyCompletion(game, makeTask(), TODAY)
    assert.equal(result.game.streak, 3)
    assert.equal(result.game.lastActiveDate, TODAY)
  })

  it('серия растёт, если вчера была активность', () => {
    const game = makeGame({ streak: 3, lastActiveDate: yesterdayKey(TODAY) })
    const result = applyCompletion(game, makeTask(), TODAY)
    assert.equal(result.game.streak, 4)
    assert.equal(result.game.lastActiveDate, TODAY)
  })

  it('после пропуска серия начинается заново с 1', () => {
    const game = makeGame({ streak: 3, lastActiveDate: '2026-12-01' })
    const result = applyCompletion(game, makeTask(), TODAY)
    assert.equal(result.game.streak, 1)
  })
})

describe('migrateGamification', () => {
  it('собирает XP только из выполненных задач', () => {
    const game = migrateGamification([
      makeTask({ id: 'high', priority: 'high', done: true, completedAt: localNoon(TODAY) }),
      makeTask({ id: 'low', priority: 'low', done: true, completedAt: localNoon(TODAY) }),
      makeTask({ id: 'active', priority: 'normal' }),
    ])
    assert.equal(game.xp, 25)
    assert.deepEqual(game.awarded, { high: 20, low: 5 })
    assert.equal(game.streak, 0)
    assert.equal(game.lastActiveDate, null)
  })

  it('пустой список даёт пустую геймификацию', () => {
    assert.deepEqual(migrateGamification([]), emptyGamification())
  })
})

describe('normalizeGamification', () => {
  it('принимает валидный объект и округляет XP вниз', () => {
    const normalized = normalizeGamification({
      xp: 10.9,
      awarded: { a: 5 },
      streak: 2,
      lastActiveDate: TODAY,
    })
    assert.deepEqual(normalized, { xp: 10, awarded: { a: 5 }, streak: 2, lastActiveDate: TODAY })
  })

  it('отклоняет невалидный XP', () => {
    for (const xp of [-1, Number.NaN, Number.POSITIVE_INFINITY, '10']) {
      assert.equal(normalizeGamification({ xp, awarded: {}, streak: 0, lastActiveDate: null }), null)
    }
  })

  it('отклоняет невалидный awarded', () => {
    assert.equal(normalizeGamification({ xp: 0, awarded: [], streak: 0, lastActiveDate: null }), null)
    assert.equal(normalizeGamification({ xp: 0, awarded: { a: -1 }, streak: 0, lastActiveDate: null }), null)
    assert.equal(normalizeGamification({ xp: 0, awarded: { a: Number.NaN }, streak: 0, lastActiveDate: null }), null)
  })

  it('отклоняет невалидную серию', () => {
    assert.equal(normalizeGamification({ xp: 0, awarded: {}, streak: 1.5, lastActiveDate: null }), null)
    assert.equal(normalizeGamification({ xp: 0, awarded: {}, streak: -1, lastActiveDate: null }), null)
  })

  it('отклоняет невалидную дату активности', () => {
    assert.equal(normalizeGamification({ xp: 0, awarded: {}, streak: 0, lastActiveDate: '11.12.2026' }), null)
    assert.equal(normalizeGamification({ xp: 0, awarded: {}, streak: 0, lastActiveDate: '2026-02-30' }), null)
  })

  it('принимает null и дату в формате YYYY-MM-DD', () => {
    assert.deepEqual(normalizeGamification({ xp: 0, awarded: {}, streak: 0, lastActiveDate: null }), emptyGamification())
    assert.deepEqual(normalizeGamification({ xp: 0, awarded: {}, streak: 0, lastActiveDate: TODAY }), {
      xp: 0,
      awarded: {},
      streak: 0,
      lastActiveDate: TODAY,
    })
  })

  it('не считает объектом null, массив и строку', () => {
    assert.equal(normalizeGamification(null), null)
    assert.equal(normalizeGamification([]), null)
    assert.equal(normalizeGamification('gamification'), null)
  })
})

describe('computeDailyProgress', () => {
  it('пустой список — 0% и «Пока нет задач»', () => {
    assert.deepEqual(computeDailyProgress([], TODAY), {
      percent: 0,
      doneToday: 0,
      active: 0,
      totalToday: 0,
      caption: 'Пока нет задач',
    })
  })

  it('две активные задачи — 0% и счётчик 0 из 2', () => {
    const progress = computeDailyProgress([makeTask({ id: 'a' }), makeTask({ id: 'b' })], TODAY)
    assert.equal(progress.percent, 0)
    assert.equal(progress.active, 2)
    assert.equal(progress.caption, 'Сегодня · 0 из 2')
  })

  it('одна из двух закрыта сегодня — 50%', () => {
    const progress = computeDailyProgress(
      [
        makeTask({ id: 'a', done: true, completedAt: localNoon(TODAY) }),
        makeTask({ id: 'b' }),
      ],
      TODAY,
    )
    assert.equal(progress.percent, 50)
    assert.equal(progress.doneToday, 1)
    assert.equal(progress.caption, 'Сегодня · 1 из 2')
  })

  it('одна из трёх — 33% (округление)', () => {
    const progress = computeDailyProgress(
      [
        makeTask({ id: 'a', done: true, completedAt: localNoon(TODAY) }),
        makeTask({ id: 'b' }),
        makeTask({ id: 'c' }),
      ],
      TODAY,
    )
    assert.equal(progress.percent, 33)
  })

  it('всё закрыто сегодня — 100% и «Сегодня · 2 из 2»', () => {
    const progress = computeDailyProgress(
      [
        makeTask({ id: 'a', done: true, completedAt: localNoon(TODAY) }),
        makeTask({ id: 'b', done: true, completedAt: localNoon(TODAY) }),
      ],
      TODAY,
    )
    assert.equal(progress.percent, 100)
    assert.equal(progress.caption, 'Сегодня · 2 из 2')
  })

  it('задачи есть, но всё закрыто раньше — 100% и «Все задачи закрыты»', () => {
    const progress = computeDailyProgress(
      [makeTask({ id: 'a', done: true, completedAt: localNoon(yesterdayKey(TODAY)) })],
      TODAY,
    )
    assert.equal(progress.percent, 100)
    assert.equal(progress.caption, 'Все задачи закрыты')
  })

  it('закрытая вчера не входит в «сегодня»', () => {
    const progress = computeDailyProgress(
      [
        makeTask({ id: 'a', done: true, completedAt: localNoon(yesterdayKey(TODAY)) }),
        makeTask({ id: 'b' }),
      ],
      TODAY,
    )
    assert.equal(progress.doneToday, 0)
    assert.equal(progress.caption, 'Сегодня · 0 из 1')
  })

  it('выполненная без completedAt не попадает в «сегодня»', () => {
    const progress = computeDailyProgress(
      [makeTask({ id: 'a', done: true, completedAt: null })],
      TODAY,
    )
    assert.equal(progress.percent, 100)
    assert.equal(progress.caption, 'Все задачи закрыты')
  })
})

describe('displayStreak', () => {
  it('без активности — 0', () => {
    assert.equal(displayStreak(makeGame({ lastActiveDate: null }), TODAY), 0)
  })

  it('активность сегодня и вчера показывает серию', () => {
    assert.equal(displayStreak(makeGame({ streak: 5, lastActiveDate: TODAY }), TODAY), 5)
    assert.equal(
      displayStreak(makeGame({ streak: 2, lastActiveDate: yesterdayKey(TODAY) }), TODAY),
      2,
    )
  })

  it('после пропуска дня серия скрывается', () => {
    assert.equal(displayStreak(makeGame({ streak: 9, lastActiveDate: '2026-12-09' }), TODAY), 0)
  })
})

describe('formatStreakDays', () => {
  it('склоняет «день/дня/дней»', () => {
    const cases: Array<[number, string]> = [
      [0, '0 дней'],
      [1, '1 день'],
      [2, '2 дня'],
      [4, '4 дня'],
      [5, '5 дней'],
      [11, '11 дней'],
      [14, '14 дней'],
      [21, '21 день'],
      [22, '22 дня'],
      [25, '25 дней'],
      [101, '101 день'],
      [111, '111 дней'],
    ]
    for (const [count, expected] of cases) {
      assert.equal(formatStreakDays(count), expected, `для ${count}`)
    }
  })
})

describe('dateKeyOffset и yesterdayKey', () => {
  it('переходит через границу года', () => {
    assert.equal(dateKeyOffset(-1, '2026-01-01'), '2025-12-31')
    assert.equal(dateKeyOffset(1, '2026-12-31'), '2027-01-01')
  })

  it('учитывает високосный февраль', () => {
    assert.equal(dateKeyOffset(1, '2028-02-28'), '2028-02-29')
    assert.equal(dateKeyOffset(-1, '2026-03-01'), '2026-02-28')
  })

  it('битую дату возвращает без изменений', () => {
    assert.equal(dateKeyOffset(1, 'не-дата'), 'не-дата')
  })

  it('yesterdayKey работает на границе месяца', () => {
    assert.equal(yesterdayKey('2026-03-01'), '2026-02-28')
  })
})

describe('localDateKey', () => {
  it('null, undefined и пустая строка дают null', () => {
    assert.equal(localDateKey(null), null)
    assert.equal(localDateKey(undefined), null)
    assert.equal(localDateKey(''), null)
  })

  it('невалидная строка даёт null', () => {
    assert.equal(localDateKey('не-дата'), null)
  })

  it('поздний UTC-вечер переходит на следующий локальный день (Москва)', () => {
    assert.equal(localDateKey('2026-12-11T22:30:00Z'), '2026-12-12')
  })

  it('дневное UTC-время остаётся тем же локальным днём', () => {
    assert.equal(localDateKey('2026-12-11T10:00:00Z'), '2026-12-11')
  })
})
