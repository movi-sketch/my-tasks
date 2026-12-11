import { register } from 'node:module'

// Разрешает импорты без расширения внутри src (как это делает Vite),
// чтобы тесты на node:test могли напрямую читать TypeScript-модули.
register('./ts-resolve.mjs', import.meta.url)
