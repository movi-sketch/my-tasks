import { spawn } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const unitDir = 'tests/unit'
const files = readdirSync(unitDir)
  .filter((file) => file.endsWith('.test.ts'))
  .sort()
  .map((file) => join(unitDir, file))

if (files.length === 0) {
  console.error(`В ${unitDir} нет тестов`)
  process.exit(1)
}

function run(args, onDone) {
  const child = spawn(process.execPath, args, {
    stdio: 'inherit',
    env: { ...process.env, TZ: 'Europe/Moscow' },
  })

  child.on('error', (error) => {
    console.error(error)
    process.exit(1)
  })

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal)
      return
    }
    onDone(code ?? 1)
  })
}

// Сначала типы тестов (tsconfig.tests.json), затем сами тесты в одном процессе:
// песочница запрещает дочерним процессам с piped stdio, test-isolation=none
// избавляет от внутреннего spawn тест-раннера.
run(['node_modules/typescript/bin/tsc', '-p', 'tsconfig.tests.json'], (typecheckCode) => {
  if (typecheckCode !== 0) {
    process.exit(typecheckCode)
  }

  run(
    ['--import', './tests/register.mjs', '--test', '--test-isolation=none', ...files],
    (testCode) => process.exit(testCode),
  )
})
