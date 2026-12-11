import { existsSync } from 'node:fs'
import { dirname, resolve as resolvePath } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HAS_EXTENSION = /\.[cm]?[jt]sx?$/

/**
 * Node не умеет разрешать `import './format'` без расширения, а исходники
 * проекта написаны в стиле Vite. Хук добавляет `.ts` / `/index.ts`.
 */
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('.') && context.parentURL && !HAS_EXTENSION.test(specifier)) {
    const base = dirname(fileURLToPath(context.parentURL))
    for (const candidate of [`${specifier}.ts`, `${specifier}.tsx`, `${specifier}/index.ts`]) {
      const path = resolvePath(base, candidate)
      if (existsSync(path)) {
        return { url: pathToFileURL(path).href, shortCircuit: true }
      }
    }
  }

  return nextResolve(specifier, context)
}
