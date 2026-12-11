/**
 * Оборачивает операцию так, чтобы параллельные вызовы использовали один промис.
 * После ошибки кэш сбрасывается: повторный вызов пробует операцию заново.
 */
export function createSingleFlight<T>(task: () => Promise<T>): () => Promise<T> {
  let promise: Promise<T> | null = null

  return () => {
    if (!promise) {
      promise = task().catch((error: unknown) => {
        promise = null
        throw error
      })
    }
    return promise
  }
}
