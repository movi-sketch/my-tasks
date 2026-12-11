import { spawn } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const dir = process.argv[2]
if (!dir) {
  console.error('usage: node scripts/run-tests.mjs <каталог с *.test.ts>')
  process.exit(1)
}

const files = readdirSync(dir)
  .filter((file) => file.endsWith('.test.ts'))
  .sort()
  .map((file) => join(dir, file))

if (files.length === 0) {
  console.error(`В ${dir} нет тестов`)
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

// Общий typecheck (включает tests/) и запуск указанного каталога без изоляции процессов.
run(['node_modules/typescript/bin/tsc', '-p', 'tsconfig.tests.json'], (typecheckCode) => {
  if (typecheckCode !== 0) process.exit(typecheckCode)

  run(
    ['--import', './tests/register.mjs', '--test', '--test-isolation=none', '--test-timeout=40000', ...files],
    (testCode) => process.exit(testCode),
  )
})
