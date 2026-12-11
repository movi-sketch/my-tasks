// Минимальные объявления Node API для тестов: @types/node в этой установке нет,
// а тянуть зависимости в песочнице нельзя. При появлении @types/node файл можно удалить.

declare const process: {
  env: Record<string, string | undefined>
}

declare module 'node:test' {  export function describe(name: string, fn: () => void): void
  export function it(name: string, fn: () => void | Promise<void>): void
  export function it(
    name: string,
    options: { skip?: boolean; timeout?: number },
    fn: () => void | Promise<void>,
  ): void
  export const mock: {
    timers: {
      enable(options: { apis?: string[]; now?: number | Date }): void
      reset(): void
    }
  }
}

declare module 'node:fs' {
  export function readFileSync(path: string | URL, encoding: 'utf8'): string
}

declare module 'node:assert/strict' {
  interface Assert {
    equal(actual: unknown, expected: unknown, message?: string): void
    deepEqual(actual: unknown, expected: unknown, message?: string): void
    ok(value: unknown, message?: string): asserts value
    rejects(promise: Promise<unknown>, expected?: RegExp | { message?: string }): Promise<void>
  }
  const assert: Assert
  export default assert
}
