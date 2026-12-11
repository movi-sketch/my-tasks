/**
 * Обёртка запуска Vitest в песочнице DSH.
 *
 * Та же проблема, что у Vite: на Windows Vite вызывает `exec("net use")`,
 * песочница запрещает дочерний процесс с перехватом вывода (EPERM).
 * Патч заставляет Vite выбрать ветку без `net use` (см. scripts/vite-sandbox.mjs).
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
    throw new Error(`EISDIR: illegal operation on a directory, realpath '${target}'`)
  }
  return nativeRealpath.call(fs.realpathSync, target, ...rest)
}

const vitestEntry = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'node_modules',
  'vitest',
  'vitest.mjs',
)

await import(/* @vite-ignore */ new URL(`file://${vitestEntry.replace(/\\/g, '/')}`).href)
