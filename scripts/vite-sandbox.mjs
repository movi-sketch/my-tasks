/**
 * Обёртка запуска Vite в песочнице DSH.
 *
 * Проблема: Vite на Windows один раз вызывает `exec("net use")`, чтобы построить
 * карту сетевых дисков. Песочница запрещает дочерние процессы с перехватом
 * вывода, и запуск падает с EPERM ещё до сборки.
 *
 * Решение: в Vite есть готовая ветка «без net use» — если
 * `fs.realpathSync.native(cwd)` бросает EISDIR, Vite переключается на
 * `fs.realpathSync` и выходит до вызова exec. Этот путь включается только для
 * проверки текущего каталога, поэтому поведение резолвинга путей не меняется.
 *
 * Использование: node scripts/vite-sandbox.mjs dev | build | preview
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const nativeRealpath = fs.realpathSync.native
const cwd = process.cwd()

fs.realpathSync.native = function sandboxedRealpath(target, ...rest) {
  let resolved = ''
  try {
    resolved = path.resolve(String(target))
  } catch {
    resolved = ''
  }
  if (resolved === cwd) {
    const error = new Error(`EISDIR: illegal operation on a directory, realpath '${target}'`)
    throw error
  }
  return nativeRealpath.call(fs.realpathSync, target, ...rest)
}

const viteEntry = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'node_modules', 'vite', 'bin', 'vite.js')
await import(/* @vite-ignore */ new URL(`file://${viteEntry.replace(/\\/g, '/')}`).href)
