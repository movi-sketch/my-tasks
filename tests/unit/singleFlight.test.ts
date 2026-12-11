import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createSingleFlight } from '../../src/lib/singleFlight.ts'

describe('createSingleFlight', () => {
  it('параллельные вызовы используют один промис', async () => {
    let calls = 0
    const run = createSingleFlight(async () => {
      calls += 1
      return 'ok'
    })

    const [first, second] = await Promise.all([run(), run()])

    assert.equal(calls, 1)
    assert.equal(first, 'ok')
    assert.equal(second, 'ok')
  })

  it('после успеха результат кэшируется', async () => {
    let calls = 0
    const run = createSingleFlight(async () => {
      calls += 1
      return calls
    })

    assert.equal(await run(), 1)
    assert.equal(await run(), 1)
    assert.equal(calls, 1)
  })

  it('после ошибки кэш сбрасывается и следующий вызов пробует снова', async () => {
    let calls = 0
    const run = createSingleFlight(async () => {
      calls += 1
      if (calls === 1) throw new Error('boom')
      return 'ok'
    })

    await assert.rejects(run(), /boom/)
    assert.equal(await run(), 'ok')
    assert.equal(calls, 2)
  })
})
