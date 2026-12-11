# Запуск dev-сервера в этом окружении (node и pnpm не в PATH).
# В обычном окружении достаточно `pnpm dev`.

$deps = Join-Path $env:USERPROFILE ".dsh\dsh-runtimes\dsh-primary-runtime\dependencies"
$node = Join-Path $deps "node\bin\node.exe"

& $node (Join-Path $PSScriptRoot "scripts\vite-sandbox.mjs") dev @args
